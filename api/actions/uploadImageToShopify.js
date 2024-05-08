import { UploadImageToShopifyGlobalActionContext } from "gadget-server";

/**
 * @param { UploadImageToShopifyGlobalActionContext } context
 */
export async function run({ params, logger, api, connections }) {
  // Your logic goes here
  console.log("Global Action uploadImageToShopify called!")

  const shopifyConnection = connections.shopify.current;
  const productId = params.productId;
  const imageUrl = params.imageUrl;

  // if(params.adaptor == 'stabilityAi') {
  //   if(params.actionExtension){
  //     return await createViaGraphql(scope, shopifyConnection, productId, imageUrl)
  //   }else{
  //     return await createViaApi(scope, shopifyConnection, productId, imageUrl);
  //   }
  // }

  // if(params.adaptor == 'openai') {
  //   return await createViaGraphql(scope, shopifyConnection, productId, imageUrl)
  // }

  if(params.adaptor == 'bria') {
    return await createViaGraphql(shopifyConnection, productId, imageUrl)
  }
};

const createViaGraphql = async (shopifyConnection, productId, imageUrl) => {
  if (imageUrl) {
    const attachMutation = `
      mutation productCreateMedia($media: [CreateMediaInput!]!, $productId: ID!) {
        productCreateMedia(media: $media, productId: $productId) {
          media {
            alt
            mediaContentType
            preview {
              image {
                id
              }
            }
            status
            mediaErrors {
              code
              details
              message
            }
            mediaWarnings {
              code
              message
            }
          }
          product {
            id
          }
          mediaUserErrors {
            code
            field
            message
          }
        }
      }
    `

    const attachInput = {
      media: [
        {
          alt: "some-alt-text",
          mediaContentType: "IMAGE",
          originalSource: imageUrl,
        }
      ],
      productId: "gid://shopify/Product/"+ productId,
    }
    
    const attachResults = await shopifyConnection.graphql(attachMutation, attachInput).catch((error) => {
      console.error("GraphQL mutation error:", error);
      return {error: error}
    });

    console.log("errors:", attachResults.productCreateMedia.mediaUserErrors)
    console.log("Attach Results:", attachResults);
    return {response: attachResults}

  }
}

const createViaApi = async (scope, shopifyConnection, productId, imageUrl) => {
  if (imageUrl) {
    const strippedUrl = imageUrl.replace("data:image/png;base64,", "");
    const results = await shopifyConnection.productImage.create(productId,
      {attachment: strippedUrl} 
    )
    return {response: results}
  }
};

export const params = {
  actionExtension: {type: 'boolean'},
  imageUrl: {type: "string"},
  productId: {type: "string"},
  adaptor: {type: "string"},
};