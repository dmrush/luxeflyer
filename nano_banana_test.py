import os
from google import genai
from PIL import Image
from io import BytesIO
from dotenv import load_dotenv

# Load environment variables
load_dotenv('.env.local')

import os
# Unset Vertex AI env variables to enforce standard API key usage
os.environ.pop('GOOGLE_GENAI_USE_VERTEXAI', None)
os.environ.pop('GOOGLE_APPLICATION_CREDENTIALS', None)

# Configure the client
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# As requested, update the prompt
prompt = "a JSON Script that indentifies images and replace them with  image1, image2"

# Create dummy images for testing to make sure code doesn't fail on open()
img1 = Image.new('RGB', (100, 100), color='red')
img1.save('girl.png')

img2 = Image.new('RGB', (100, 100), color='blue')
img2.save('tshirt.png')

image1 = Image.open("girl.png")
image2 = Image.open("tshirt.png")

print("Submitting request to nanobanana api (gemini-2.5-flash-image)...")
# Submit prompt to the nanobanana api
response = client.models.generate_content(
    model="gemini-2.5-flash-image",
    contents=[prompt, image1, image2],
)

print("Response received.")

# Iterate through the parts to find and save the image or text.
for part in response.candidates[0].content.parts:
    if part.text is not None:
        print("Text:", part.text)
    elif part.inline_data is not None:
        image = Image.open(BytesIO(part.inline_data.data))
        image.save("girl-with-tshirt.png")
        print("Image saved to girl-with-tshirt.png")
