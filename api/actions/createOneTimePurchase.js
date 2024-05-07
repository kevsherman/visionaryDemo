import { CreateOneTimePurchaseGlobalActionContext } from "gadget-server";

/**
 * @param { CreateOneTimePurchaseGlobalActionContext } context
 */
export async function run({ params, logger, api, connections }) {
  // Your logic goes here
  console.log("createOneTimePurchase action called!");

  const creditPlans = [
    { name: "25 Credits", credits: 25, price: 0.99 },
    // { name: "50 Credits", credits: 50, price: 1.99 },
    { name: "100 Credits", credits: 100, price: 3.49 },
    { name: "500 Credits", credits: 500, price: 14.99 },
    // { name: "1000 Credits", credits: 1000, price: 29.99 }  
  ]

  const credits = params.credits;
  const plan = creditPlans.find(plan => plan.credits === credits);
  const price = plan.price;
  const planName = plan.name;

  let baseUrl; 

  if (process.env.NODE_ENV == 'development') {
    baseUrl = "https://visionary--development.gadget.app"
  } else {
    baseUrl = "https://visionary.gadget.app"
  }

  const results = await connections.shopify.current.graphql(`
    mutation {
      appPurchaseOneTimeCreate(
        test: true,
        name: "${planName}",
        returnUrl: "${baseUrl}/finish-payment?shop_id=${connections.shopify.currentShopId}",
        price: {
          amount: "${price}"
          currencyCode: USD
        }
      ) {
        userErrors {
          field
          message
        }
        confirmationUrl
      }
    }
  `);

  const confirmationUrl = results.appPurchaseOneTimeCreate.confirmationUrl;
  const errors = results.appPurchaseOneTimeCreate.userErrors;

  return { confirmationUrl: confirmationUrl, errors: errors };
};

export const params = {
  credits: { type: "number" },
};