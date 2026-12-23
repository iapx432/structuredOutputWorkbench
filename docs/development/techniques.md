# Application Development Techniques

## Image Format
Bitmap icons should have the .webp format.
If your file is in .png, convert it to .webp using this kind of terminal command executed from the project root location.

`py -c "from PIL import Image; Image.open('assets/icons/icon-logo-openmatrixproject.png').save('assets/icons/icon-logo-openmatrixproject.webp', lossless=True)"`


