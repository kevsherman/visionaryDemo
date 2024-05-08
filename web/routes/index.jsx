import { useFindMany, useFindOne, useFindFirst, useQuery, useGlobalAction } from "@gadgetinc/react";
import { useState, useCallback, useEffect } from 'react'
import { Card, Box, Button, FooterHelp, Frame, InlineStack, InlineGrid, Layout, Page, Spinner, Text, BlockStack, 
  Toast, Icon, ResourceList, ResourceItem, Divider, MediaCard, TextField, Form, FormLayout } from "@shopify/polaris";
import {
    StarFilledIcon,
    StarIcon,
    // MagicMinor,
    ArrowLeftIcon,
    SelectIcon,
    WalletIcon
  } from '@shopify/polaris-icons';

import logoUrl from "../assets/VisionaryLogo.png";

import { Modal, TitleBar, useAppBridge } from "@shopify/app-bridge-react";

import { api } from "../api";

// const selected = await shopify.resourcePicker({type: 'product'});

export default function () {
  const shopify = useAppBridge();

  const [selectedProductId, setSelectedProductId] = useState('');
  const [showSelectedProduct, setShowSelectedProduct] = useState(false);
  const [selectedImageSource, setSelectedImageSource] = useState('');
  const [prompt, setPrompt] = useState('');

  const [selectedGeneratedImage, setSelectedGeneratedImage] = useState(null); 
  const [displaySaveButton, setDisplaySaveButton] = useState(false);

  const [generatedImages, setGeneratedImages] = useState([]);

  // Call Gadget Actions
  const [generateImageResult, generateImage] = useGlobalAction(api.generateAiImage);
  const [uploadImageResult, uploadImage] = useGlobalAction(api.uploadImageToShopify);

  // Add credits
  const [createOneTimePurchaseResult, createOneTimePurchase] = useGlobalAction(api.createOneTimePurchase);

  const purchase = useCallback(async (params) => {
    const result = await createOneTimePurchase(params);
    console.log("and heres the result.confirmationUrl", result.data.confirmationUrl)
    open(result.data.confirmationUrl, "_top");
  })

  // Engine Selection
  const [selectedEngine, setSelectedEngine] = useState('bria');

  // MODAL CONFIG
  // Product Modal
  const [activeProductModal, setActiveProductModal] = useState(false);
  const handleProductModalChange = useCallback(() => setActiveProductModal(activeProductModal => !activeProductModal), []);

  useEffect(() => {
    shopify.modal.toggle('product-modal');
  }, [activeProductModal]);

  // Credit Modal
  const [activeCreditModal, setActiveCreditModal] = useState(false);
  const handleCreditModalChange = useCallback(() => setActiveCreditModal(activeCreditModal => !activeCreditModal), []);

  useEffect(() => {
    shopify.modal.toggle('credit-modal');
  }, [activeCreditModal]);

  // Toast Notification - Success - Definitely needs upgrading
  const [activeSaveNotification, setActiveSaveNotification] = useState(false);
  const toggleActiveSaveNotification = useCallback(() => setActiveSaveNotification((active) => !active), []);

  const toastMarkup = activeSaveNotification ? (
    <Toast
      content="Image saved"
      duration={10000}
      onDismiss={toggleActiveSaveNotification}
    />
  ) : null;

  // Toast Notification - Error message handling
  const [error, setError] = useState("")
  const [activeErrorNotification, setActiveErrorNotification] = useState(false);
  const toggleActiveErrorNotification = useCallback(() => setActiveErrorNotification((active) => !active), []);

  const errorToast = activeErrorNotification ? (
    <Toast
      content={error}
      duration={10000}
      onDismiss={toggleActiveErrorNotification}
    />
  ) : null;

  ///////////////////////////////

  const [shopResult, refetchShop] = useFindFirst(api.shopifyShop, {
    select: {
      id: true,
      credits: true,
      name: true,
    },
  });

  const [productsResult, _refetch] = useFindMany(api.shopifyProduct, {
    select: {
      id: true,
      title: true,
    }
  });

  const [selectedProductResult, refetchProduct] = useFindOne(api.shopifyProduct, selectedProductId, {
    select: {
      id: true,
      title: true,
      images: {
        edges: {
          node: { source: true },
        },
      },
    }
  });

  // When a new product is selected: set the selectedProductId, clear the displayed image, and clear the generated images
  const handleSelectProductChange = useCallback((selectedProductId) => 
    {
      console.log("Setting the product id:", selectedProductId);
      setSelectedProductId(selectedProductId);
      setShowSelectedProduct(true);
      setSelectedImageSource(null);
      setSelectedGeneratedImage(null);
      setGeneratedImages([]);
      setPrompt("");
    }, []);

  // When selectedProductId is updated, refetch the new product details/images
  useEffect(() => {
    if (selectedProductId) {
      refetchProduct();
    }
  }, [selectedProductId, refetchProduct]);
    
  // When image selected for product, set selectedImageSource, and close the modal
  const handleImageClick = useCallback((imageSource) => {
    console.log("IMAGE SELECTED");
    
    setSelectedImageSource(imageSource);
    console.log("ImageSource", imageSource)
    handleProductModalChange();
  }, []);


  // When the generated image is saved, refetch the product images and remove the generated one
  useEffect(() => {
    if (uploadImageResult.data) {
      setActiveSaveNotification(true);
    
      // replace polling with webhook based solution (then you can display a spinner while we wait)
      let intervalId = setInterval(() => {
        refetchProduct();
      }, 1000); // Refetch every 1 seconds

      // Stop polling after 5 seconds (or when component is unmounted)
      setTimeout(() => {
        clearInterval(intervalId);
      }, 5000);

      return () => clearInterval(intervalId); // Clear the interval when the component is unmounted
    }
  }, [uploadImageResult.data]);

  // When results are returned for generate image, display the save button
  // and add the results to a variable to gather multiple rounds of generation
  // and refetch the shop's credit count
  // If error returned, trigger the error toast notification
  useEffect(() => {
    if (generateImageResult.data && generateImageResult.data.imageUrls) {
      setGeneratedImages(prevImages => [...generateImageResult.data.imageUrls, ...prevImages]);
      setDisplaySaveButton(true);
      refetchShop();
    }

    if (generateImageResult.data && generateImageResult.data.error) {
      console.log("ERROR:", generateImageResult.data.error)
      setError(generateImageResult.data.error)
      setActiveErrorNotification(true)
    }
    
  }, [generateImageResult.data]);

  // When page loads, detect any url params and set any state accordingly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldOpenCreditModal = params.get('openCreditModal') === 'true';
    if (shouldOpenCreditModal) {
      setActiveCreditModal(true);
    }
  }, [])  

 

  if (productsResult.error) {
    return (
      <Page title="Error">
        <Text variant="bodyMd" as="p">
          Error: {productsResult.error.toString()}
        </Text>
      </Page>
    );
  }

  if (productsResult.fetching) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100%",
          width: "100%",
        }}
      >
        <Spinner accessibilityLabel="Spinner example" size="large" />
      </div>
    );
  }

  const options = productsResult.data ? productsResult.data.map((item) => {
      return {label: item.title, value: item.id};
  }) : (() => {
      return [];
  })();


  return (
    <Frame>
      <Page
        title={
          selectedProductResult.data && selectedImageSource ? (
            selectedProductResult.data.title
          ) : ("Select an Image")
        }
        secondaryActions={[
          // {
          //   content: "Select Product Image",
          //   icon: SelectIcon,
          //   accessibilityLabel: "Select Product Image",
          //   onAction: handleProductModalChange,
          // },
          {
            content: (
              <InlineStack blockAlignment='center'>
                {shopResult.data && shopResult.data.credits != 0 ? `${shopResult.data.credits} credits` : "0 credits - Add Now" }
              </InlineStack>
            ),
            icon: WalletIcon,
            accessibilityLabel: "Secondary action label",
            onAction: handleCreditModalChange,
          },
        ]}
      >

      <Modal id="product-modal" variant="base">
        <TitleBar title={showSelectedProduct ? "Select an Image" : "Select a Product"}>      
          {showSelectedProduct && (
            <button onClick={() => setShowSelectedProduct(false)}>Back</button>
          )}    
        </TitleBar>

        <div>
          {showSelectedProduct ? (
             // Display selected product's images
             <BlockStack gap="100" style={{margin: '10px', padding: '10px'}}>
             {selectedProductResult && (
               <InlineGrid columns="4" gap="400" alignItems="center">
                 {(() => {
                   if (selectedProductResult.fetching) {
                     return <Spinner></Spinner>;
                   }
                   if (selectedProductResult.error) {
                     return <div>Error: {selectedProductResult.error.message}</div>;
                   }
                   return selectedProductResult.data.images.edges.map((image, index) => (
                     <button 
                       onClick={() => handleImageClick(image.node.source)}
                       style={{ 
                         cursor: "pointer",
                         height: "100%", 
                         width: "100%",
                         maxHeight:"150px",
                         maxWidth:"150px",
                         padding:0, 
                         margin: 0,
                         overflow: 'hidden',
                         borderRadius: "10px",
                         border: (selectedImageSource === image.node.source) // Apply the blue border to the first image
                         ? "2px solid blue"
                         : "1px solid var(--p-color-border-secondary)"
                       }}>
                         <img
                           key={image.node.source}
                           src={image.node.source}
                           alt="Product Image"
                           style={{
                             objectFit: 'cover',
                             display:"block"
                           }} />
                     </button>
                   ));
                 })()}
               </InlineGrid>
             )}
           </BlockStack>
          ) : (
            <div>
              <ResourceList
                resourceName={{singular: 'product', plural: 'products'}}
                items={options}
                selectedItems={selectedProductId}
                renderItem={(item) => {
                  const {label, value} = item;
                  return (
                    <ResourceItem
                      id={value}
                      // media={media}
                    >
                      <div onClick={() => handleSelectProductChange(value)}>
                        <Text variant="bodyMd" fontWeight="bold" as="h3">
                          {label}
                        </Text>
                      </div>
                    </ResourceItem>
                  );
                }}
              />
            </div>
          )}

        </div>
          {/* <TitleBar title={
              showSelectedProduct ? 
              (
                <>
                  <div onClick={() => setShowSelectedProduct(false)} style={{ cursor: "pointer" }}>
                    <Icon
                      source={ArrowLeftIcon}
                      tone="base"
                    />
                  </div>
                  <div>Select an Image</div>
                </>
              ) 
              : 
              "Select a Product"
            }
          >
          </TitleBar> */}
      </Modal>

      <Modal id="credit-modal" variant="base">
          <Box padding="400">
            <BlockStack inlineAlign="center">
              <Text variant="headingXl">Ditch the subscriptions</Text> 
              <Text variant="headingMd">Only pay for what you need</Text>
              <br />
              <Text alignment="center">
                Get continued access to the best in class generative AI background generation.  
                Our models are constantly improving, with regular new features and releases.
              </Text>
              <br />
              <Divider />
              <br />
            </BlockStack>
            <InlineGrid gap="400" columns={3}>
              <Card>
                <BlockStack inlineAlign="center">
                  <Text variant="headingMd">Micro Pack</Text>
                  <InlineStack>
                    <Icon source={StarFilledIcon} tone="success" />
                    <Icon source={StarIcon} tone="subdued" />
                    <Icon source={StarIcon} tone="subdued" />
                  </InlineStack>
                  <br />

                  <Text variant="headingSm">25 Credits</Text>
                  <br />
                  <div>$0.99</div>
                  <br />
               
                  <Button 
                    size="large"
                    variant="primary"
                    onClick={() => purchase({credits: 25})}
                    loading={createOneTimePurchaseResult.fetching}
                    >
                    Buy Now
                  </Button>
                </BlockStack>
              </Card>

              {/* Make this Pack emphasized, slightly larger, shadow, *most popular* banner above */}
              <Card>
                <BlockStack inlineAlign="center">                  
                  <Text variant="headingMd">Basic Pack</Text>
                  <InlineStack>
                    <Icon source={StarFilledIcon} tone="success" />
                    <Icon source={StarFilledIcon} tone="success" />
                    <Icon source={StarIcon} tone="subdued" />
                  </InlineStack>
                  <br />

                  <Text variant="headingSm">100 Credits</Text>
                  <br />
                  <div>$3.49</div>
                  <br />
               

                  <Button 
                    size="large"
                    variant="primary"
                    onClick={() => purchase({credits: 100})}
                    loading={createOneTimePurchaseResult.fetching}
                    >
                    Buy Now
                  </Button>
                  
                  <Text>Save 10%</Text>

                </BlockStack>
              </Card>

              <Card>
                <BlockStack inlineAlign="center">
                  <Text variant="headingMd">Pro Pack</Text>
                  <InlineStack>
                    <Icon source={StarFilledIcon} tone="success" />
                    <Icon source={StarFilledIcon} tone="success" />
                    <Icon source={StarFilledIcon} tone="success" />
                  </InlineStack>
                  <br />
                  <Text variant="headingSm">500 Credits</Text>
                  <br />
                  <div>$14.99</div>
                  <br />
               
                  <Button 
                    size="large"
                    variant="primary"
                    onClick={() => purchase({credits: 500})}
                    loading={createOneTimePurchaseResult.fetching}
                    >
                    Buy Now
                  </Button>

                  <Text>Save 25%</Text>
                </BlockStack>
              </Card>
            </InlineGrid>
          </Box>

      </Modal>

        <InlineGrid columns={{ xs: 1, md: "2fr 1fr" }} gap="400">
          <BlockStack gap="400">
            { !selectedImageSource && (
              <div onClick={handleProductModalChange} style={{ cursor: "pointer"}}>
                <Card>
                  <Text variant="headingLg" alignment="center">Visionary</Text>
                  <Text variant="headingMd" alignment="center">
                    Creative backgrounds made simple
                  </Text>
                  <br />
                  <Divider />
                  <br />

                  <InlineGrid rows={2}>
                    <MediaCard
                      title="Start Creating Now!"
                      description={
                        <div>
                          <BlockStack gap="200">
                            {/* <Text>
                              Unleash creativity on your product photos with four simple steps:
                            </Text> */}
                            <ul>
                              <li style={{margin: "5px"}}><Text variant="bodyLg">Select a product image</Text></li>
                              <li style={{margin: "5px"}}><Text variant="bodyLg">Describe your ideal background</Text></li>
                              <li style={{margin: "5px"}}><Text variant="bodyLg">Let AI reimagine your image</Text></li>
                              <li style={{margin: "5px"}}><Text variant="bodyLg">Save and use the images you love!</Text></li>
                            </ul>
                          </BlockStack>
                        </div>
                      }
                    >
                      <img
                        alt="Begin your creative journey with Visionary"
                        width="100%"
                        height="100%"
                        style={{
                          objectFit: 'cover',
                          objectPosition: 'center',
                          borderRadius: '4px', // Adds rounded corners to the image
                        }}
                        src={logoUrl} // Ensure this URL points to an inviting and relevant image
                      />
                    </MediaCard>
                  </InlineGrid>
                </Card>
              </div>

            )}
           
            {selectedImageSource && (
              <Card roundedAbove="sm">
                <BlockStack gap="400">
                  { toastMarkup }
                  { errorToast }

                  {selectedGeneratedImage ? (
                    <div>                
                      <img src={selectedGeneratedImage} style={{borderRadius: "10px"}}/>

                      <br />

                      {displaySaveButton && (
                        <Button 
                          fullWidth={true}
                          onClick={() => uploadImage({imageUrl: selectedGeneratedImage, productId: selectedProductId, adaptor: generateImageResult.data.adaptor})}
                          loading={uploadImageResult.fetching}
                        >
                          Save Image
                        </Button>
                      )}
                    </div>

                  ) : (
                    <div>
                      <img src={selectedImageSource} style={{borderRadius: "10px"}}/>
                    </div>
                  )}
                </BlockStack>
              </Card>
            )}

            {generatedImages.length != 0 && (
              <Card roundedAbove="sm">
                {/* Display the newly generated images in a grid */}
                <BlockStack gap="400">
                  <InlineGrid columns="4" gap="200" alignItems="center">
                    { generatedImages.map((url, index) => (
                      <button 
                      onClick={() => setSelectedGeneratedImage(url)}
                      style={{ 
                        cursor: "pointer",
                        height: "100%", 
                        width: "100%",
                        maxHeight:"150px",
                        maxWidth:"150px",
                        padding:0, 
                        margin: 0,
                        overflow: 'hidden',
                        borderRadius: "10px",
                        border: (selectedGeneratedImage === url) // Apply the blue border to the first image
                        ? "2px solid blue"
                        : "1px solid var(--p-color-border-secondary)"
                      }}>
                        <img
                          key={url}
                          src={url}
                          alt="Product Image"
                          style={{
                            objectFit: 'cover',
                            display:"block"
                          }} />
                      </button>
                    ))}
                  </InlineGrid>
                 </BlockStack>
              </Card>
             )}  
           </BlockStack>

          {/* Column Two - Settings  */}
        
          <BlockStack gap={{ xs: "400", md: "200" }}>
            
            {/* <Card roundedAbove="sm">
              <BlockStack gap="400">

                <p>Select Engine</p>
                <InlineStack>
                  <ButtonGroup variant="segmented">

                    <Button pressed={true} onClick={handleStabilityAiButtonClick}>
                      StabilityAi - SDXL
                    </Button>
                    <Button disabled={true} pressed={false} onClick={handleOpenAiButtonClick}>
                      Dall-e-3 *Coming Soon*
                    </Button>
                  </ButtonGroup>


                  <Button pressed={blend} onClick={handleBlendButtonClick}>
                    Blend
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card> */}

            <Card roundedAbove="sm">
              <BlockStack gap="400">
                  <Button 
                    fullWidth
                    onClick={handleProductModalChange}>
                      <InlineStack blockAlign="center">
                        <Icon source={SelectIcon} /> Select Product Image
                      </InlineStack>
                  </Button>
              </BlockStack>
            </Card> 
            

            <Card roundedAbove="sm">
              <BlockStack gap="400">
                <Form>
                  <FormLayout>
                    <TextField
                      label="Image Prompt"
                      value={prompt}
                      multiline={4}
                      maxHeight={285}
                      onChange={setPrompt} 
                      placeholder="Describe the new background you wish your product to appear on"
                    />
                  </FormLayout>
                </Form>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="400">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={
                    (shopResult.data && shopResult.data.credits == 0) ? (
                      () => handleCreditModalChange()
                    ):(
                      () => generateImage({
                              imageUrl: selectedImageSource,
                              productId: selectedProductId, 
                              prompt: prompt, 
                              adaptor: selectedEngine, 
                            })
                    )}
                  loading={generateImageResult.fetching}
                  disabled={!selectedImageSource}
                > 
                { 
                  (shopResult.data && shopResult.data.credits == 0) ? (
                    "Add Credits to Generate New Images"
                  ) : "Generate New Images"
                }
                  
                </Button>
              </BlockStack>
            </Card>

            {selectedImageSource && selectedGeneratedImage && (
              <Card roundedAbove="sm">
                <BlockStack gap="400">
                  <h3>Source Image</h3>
                  
                  {selectedImageSource && (
                    <img src={selectedImageSource} style={{borderRadius: "10px"}}/>
                  )}
                </BlockStack>
              </Card>
            )}
          </BlockStack>
        </InlineGrid>
        
      </Page >
    </Frame>
  );
}
