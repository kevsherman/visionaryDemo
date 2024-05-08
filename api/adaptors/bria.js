import fetch from 'node-fetch'
import FormData from 'form-data'

const briaApiKey = process.env.BRIA_API_KEY;

export async function handleBriaAdaptor(imageUrl, prompt) {
  try {
    const visualId = await registerRoute(imageUrl);
    // getInfo(visualId);
    const result = await replaceBackground(visualId, prompt);
    return result;
  } catch (error) {
    console.log(`Failure generating via BRIA API: ${error.message}`);
    throw new Error(`Failure generating via BRIA API: ${error.message}`);
  }
}

//Bria steps
// 1 - register the route with a call to /register (returns the visualId)
// 2* - call /mask_generator to generate masks - perhaps not necessary
// 3 - call /replace_bg

async function registerRoute(imageUrl) {

  const url = "https://engine.prod.bria-api.com/v1/register"

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      api_token: briaApiKey
    },
    body: JSON.stringify({
      image_url: imageUrl
    })
  })

  const result = await response.json();

  console.log("This is the new Visual ID:", result);
  const visualId = result.visual_id

  if(visualId) {
    return visualId; 
  } else {
    throw new Error('Failure generating a Visual ID from Bria', result)
  }
}

async function replaceBackground(visualId, prompt) {

  console.log("Replacing background with prompt:", prompt)

  const response = await fetch(
    `https://engine.prod.bria-api.com/v1/${visualId}/replace_bg`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        api_token: briaApiKey
      },
      body: JSON.stringify({
        bg_prompt: prompt,
        placement_type: 'original',
        num_results: 1,
        refine_prompt: true,
        sync: true
      })
    }
  );

  const result = await response.json();

  if(result) {
    console.log("Replace bg response:", result)
    let resultUrl = result.result[0][0];
    console.log(resultUrl);
    return resultUrl; 
  } else {
    throw new Error('Failure generating a bg replace from Bria', result)
  }
}

// async function getInfo(visualId) {
//   const query = new URLSearchParams({lean: 'false'}).toString();

//   const resp = await fetch(
//     `https://engine.prod.bria-api.com/v1/${visualId}/background/info?${query}`,
//     {
//       method: 'GET',
//       headers: {api_token: briaApiKey}
//     }
//   );

//   const data = await resp.text();
//   console.log(data);
// }

// async function registerRouteViaUpdate(imageBuffer) {
//   console.log("here is the api key:", briaApiKey);
//   console.log("Registering Route at BRIA");

//   const url = "https://engine.prod.bria-api.com/v1/upload"

//   const form = new FormData();
//   form.append('file', imageBuffer, {filename: 'test_image.jpeg', contentType: 'image/jpeg'});

//   const headers = {
//     'api_token': briaApiKey
//   }
  
//   const finalHeaders = Object.assign({}, headers, form.getHeaders());

//   const response = await fetch(url, {
//       method: 'POST',
//       body: form,
//       headers: finalHeaders
//   })

//   const result = await response.json();

//   console.log("This is the new Visual ID:", result);
//   const visualId = result.visual_id

//   if(visualId) {
//     return visualId; 
//   } else {
//     throw new Error('Failure generating a Visual ID from Bria', result)
//   }
// }