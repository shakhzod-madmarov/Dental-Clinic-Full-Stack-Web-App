import sharp from "sharp";
import fs from "fs/promises";

export const sanitizeAndReencodeImage = async (inputPath, outputPath) => {
   await sharp(inputPath, { failOn: "error" })
    .rotate() 
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(outputPath);

  await fs.unlink(inputPath).catch(() => {});
};
