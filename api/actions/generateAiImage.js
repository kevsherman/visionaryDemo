import { GenerateAiImageGlobalActionContext, save } from "gadget-server";

import { Buffer } from 'buffer'; 
import { handleOpenAiAdaptor } from './adaptors/openAi';
import { handleStabilityAiAdaptor } from './adaptors/stabilityAi';
import { handleHuggingFaceAdaptor } from './adaptors/huggingFace';
import { handleBriaAdaptor } from '../adaptors/bria';

/**
 * @param { GenerateAiImageGlobalActionContext } context
 */
export async function run({ params, logger, api, connections }) {
  try {
    const { imageUrl, productId, prompt, adaptor } = params;
    console.log("here is the supplied imageUrl", imageUrl);
    console.log("We've entered the Global action, here are the params: ", params);
    
    if (prompt.length === 0) {
      throw new Error("Must provide a valid prompt");
    }

    const shopId = connections.shopify.currentShopId;
    const shop = await api.shopifyShop.findOne(shopId);

    if (shop.credits < 4) {
      logger.info("User has run out of credits. Shop:", shop);
      throw new Error("Not enough credits. Add more credits and try again.");
    }

    let resultUrl;
    var filteredResultCount = 0

    switch (adaptor) {
      case 'bria':
        console.log("Sending to BRIA");
        const briaResult = await handleBriaAdaptor(imageUrl, prompt);
        console.log("HERE IS THE BRIA RESULT:", briaResult);
        resultUrl = [briaResult];
        break;
      default:
        throw new Error("Invalid adaptor specified");
    }

    await deductCredits(shop, filteredResultCount);
    return { imageUrls: resultUrl, error: null, adaptor };

  } catch (error) {
    logger.error("Error occurred:", error);
    return { imageUrls: null, error: error.message };
  }
};

const deductCredits = async (shop, filteredResultCount) => {
  console.log('Number of filtered Results:', filteredResultCount);
  console.log("pre credits:", shop.credits)

  const amount = 1 - filteredResultCount;
  shop.credits = shop.credits - amount;
  await save(shop);

  console.log("post credits:", shop.credits)
}

export const params = {
  imageUrl: {type: "string"},
  adminExtension: {type: "boolean"},
  productId: {type: "string"},
  prompt: {type: "string"},
  adaptor: {type: "string"},
};
