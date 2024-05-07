export default async function route({request, reply}) {
  console.log("HIT THE FINISH PAYMENT METHOD!");

  const { api, connections } = request;

  const shopify = await connections.shopify.forShopId(request.query.shop_id);

  // make an API call to Shopify to validate that the charge object for this shop is active
  const result = await shopify.graphql(`
    query {
      node(id: "gid://shopify/AppPurchaseOneTime/${request.query.charge_id}") {
        id
        ... on AppPurchaseOneTime {
          status
          name
        }
      }
    }
  `);

  if (result.node.status != "ACTIVE") {
    // the merchant has not accepted the charge, so we can show them a message
    await reply.code(400).send("Invalid charge ID specified");
    return;
  }

  // the merchant has accepted the charge, so we can grant them access to our application
  // example: mark the shop as paid by setting a `plan` attribute, this may vary for your billing model
  // await api.internal.shopifyShop.update(request.query.shop_id, { plan: "basic" });
  
  const creditPlans = [
    { name: "25 Credits", credits: 25, price: 0.99 },
    // { name: "50 Credits", credits: 50, price: 1.99 },
    { name: "100 Credits", credits: 100, price: 3.49 },
    { name: "500 Credits", credits: 500, price: 14.99 },
    // { name: "1000 Credits", credits: 1000, price: 29.99 }  
  ]

  const shop = await api.shopifyShop.findFirst(request.query.shop_id);

  const planName = result.node.name;
  const plan = creditPlans.find(plan => plan.name === planName);
  const creditsPurchased = plan.credits;
  const currentCredits = shop.credits;
  const totalCredits = currentCredits + creditsPurchased;

  await api.internal.shopifyShop.update(request.query.shop_id, {credits: totalCredits})

  // send the user back to the embedded app

  //WARNING ***  THIS COULD BREAK -> Ensure that shopName works for shops that have custom domains set up.
  const shopUrl = shopify.options.shopName;
  const strippedUrl = shopUrl.replace(".myshopify.com", "");
  
  await reply.redirect(`https://admin.shopify.com/store/${strippedUrl}/apps/visionary-1`);
};