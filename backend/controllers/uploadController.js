import { getCloudinary } from "../config/cloudinary.js";

export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image uploaded" });
    }
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return res.status(500).json({ message: "Image upload is not configured" });
    }

    const cloudinary = getCloudinary();
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "eventhub",
          resource_type: "image",
          transformation: [{ width: 1200, crop: "limit" }],
        },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded))
      );
      stream.end(req.file.buffer);
    });

    res.status(201).json({ url: result.secure_url });
  } catch (error) {
    console.error("Image upload failed:", error.message);
    res.status(500).json({ message: "Could not upload the image" });
  }
};
