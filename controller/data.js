import prisma from "../exportPrisma.js";
import jwt from "jsonwebtoken";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const encode = (string) => {
  const uriComponentSafe = encodeURIComponent(string);
  const chars = uriComponentSafe.split("");
  const copyChars = chars;
  copyChars.forEach((char, index) => {
    if (char === "!") chars[index] = "%21";
    if (char === "*") chars[index] = "%2A";
    if (char === "'") chars[index] = "%27";
    if (char === "(") chars[index] = "%28";
    if (char === ")") chars[index] = "%29";
  });
};

const storeImages = async (req, ext, photos) => {
  const output = [];
  for (const photo of photos) {
    try {
      const { name, buffer } = photo;
      const file = Buffer.from(buffer, "base64");

      const split = name.split(".");
      const fileName =
        split.length > 2
          ? split.slice(0, -(split.length - 2)).join(".")
          : split[0];
      const fileExt = split[split.length - 1];
      console.log(name, fileName, fileExt);
      const url = path.join(
        __dirname,
        "../images/",
        `${encode(fileName)}-for-${encode(ext)}.${fileExt}`
      );
      await fs.writeFile(url, file);
      output.push({
        url: `${req.protocol}://${req.get("host")}/images/${encode(
          fileName
        )}-for-${encode(ext)}.${fileExt}`,
        fileName: `${encode(fileName)}-for-${encode(ext)}.${fileExt}`,
      });
    } catch (err) {
      console.log(err);
      return null;
    }
  }
  return output;
};
const serverError = (res, err) => {
  res.status(500).end("Server error");
  console.log(err);
};

const validate = (token) => {
  console.log(token);

  token = token.split(" ")[1];
  const decodedToken = jwt.verify(token, process.env.key);
  return decodedToken;
};

export const searchStores = async (req, res) => {
  try {
    const stores = await prisma.store.findMany({
      where: {
        name: {
          contains: req.body.name,
        },
      },
      include: {
        owner: true,
        pictures: {
          select: {
            url: true,
          },
        },
      },
      skip: req.query.page ? (+req.query.page - 1) * 20 : 0,
      take: 20,
    });

    res.status(200).json(stores);
  } catch (err) {
    return serverError(res, err);
  }
};

export const browseProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      skip: req.query.page ? (+req.query.page - 1) * 20 : 0,
      take: 20,
      include: {
        pictures: {
          select: {
            url: true,
          },
        },
        store: {
          select: {
            name: true,
          },
        },
      },
    });
    res.status(200).json(products);
  } catch (err) {
    return serverError(res, err);
  }
};

export const searchProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        name: {
          contains: req.body.name,
        },
      },
      skip: req.query.page ? (+req.query.page - 1) * 20 : 0,
      take: 20,
      include: {
        pictures: {
          url: true,
        },
        store: {
          select: {
            name: true,
          },
        },
      },
    });

    res.status(200).json(products);
  } catch (err) {
    return serverError(res, err);
  }
};

export const getUserById = async (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).end("Bad req");
  try {
    const user = await prisma.user.findUnique({
      where: {
        id,
      },
    });
    if (!user) return res.status(404).end("User not found");
    res.status(200).json(user);
  } catch (err) {
    return serverError(res, err);
  }
};

export const getProductbyId = async (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).end("Bad req");
  try {
    const product = await prisma.product.findUnique({
      where: {
        id,
      },
      include: {
        pictures: true,
        store: true,
      },
    });
    if (!product) return res.status(404).end("Product not found");
    res.status(200).json(product);
  } catch (err) {
    return serverError(res, err);
  }
};

export const getStoreById = async (req, res) => {
  const { id } = req.params;
  console.log(id);
  if (!id) return res.status(400).end("Bad req");
  try {
    const store = await prisma.store.findUnique({
      where: {
        id,
      },
      include: {
        pictures: true,
        products: {
          include: {
            pictures: true,
          },
        },
        owner: true,
      },
    });
    if (!store) return res.status(404).end("Store not found");
    res.status(200).json(store);
  } catch (err) {
    return serverError(res, err);
  }
};

export const getAllStoresForUser = async (req, res) => {
  try {
    let id;
    if ("token" in req.headers) id = validate(req.headers.token).userId;
    else id = req.params.id;

    const user = await prisma.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) return res.status(404).json("User doesnt exist");

    const stores = await prisma.store.findMany({
      where: {
        ownerId: id,
      },
      orderBy: {
        name: "asc",
      },
      include: {
        pictures: {
          select: {
            url: true,
          },
        },
      },
    });

    if (!stores.length)
      return res.status(404).end("stores not found for this user");

    res.status(200).json(stores);
  } catch (err) {
    return serverError(res, err);
  }
};

export const createStoresForUser = async (req, res) => {
  try {
    const { name, description, address } = req.body;
    let { pictures } = req.body;
    console.log(pictures);

    const { token } = req.headers;
    if (!token) return res.status(403).end("Access Denied.");
    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
    });
    if (!user) return res.status(404).end("User not found");

    const existingStore = await prisma.store.findUnique({
      where: {
        name,
      },
    });
    if (existingStore)
      return res.status(400).end("Store with this name exists");

    if (pictures && pictures.length) {
      pictures = await storeImages(req, name, pictures);
      console.log(pictures);
    }

    await prisma.user.update({
      where: {
        id: decodedToken.userId,
      },
      data: {
        stores: {
          create:
            pictures && pictures.length
              ? {
                  name,
                  description,
                  address,
                  pictures: {
                    createMany: {
                      data: pictures,
                      skipDuplicates: true,
                    },
                  },
                }
              : {
                  name,
                  description,
                  address,
                },
        },
      },
    });
    res.status(201).json(user);
  } catch (err) {
    serverError(res, err);
  }
};

export const createProductsForStore = async (req, res) => {
  try {
    const { name, price, description, stock } = req.body;
    let { pictures } = req.body;
    const storeId = req.params.id;

    const token = req.headers.token;

    if (!token) return res.status(403).end("Access Denied");

    const decodedToken = validate(token);

    const store = await prisma.store.findUnique({
      where: {
        id: storeId,
      },
      select: {
        ownerId: true,
      },
    });
    if (!store) return res.status(404).end("Store not found");

    const existingProduct = await prisma.product.findUnique({
      where: {
        name,
      },
    });

    if (existingProduct)
      return res.status(400).end("Product with this name exists");

    if (store.ownerId != decodedToken.userId)
      return res.status(403).end("Access Denied");

    if (pictures && pictures.length) {
      pictures = await storeImages(req, name, pictures);
      console.log(pictures);
    }

    const newStore = await prisma.store.update({
      where: {
        id: storeId,
      },
      data: {
        products: {
          create: {
            name,
            stock: parseInt(stock),
            price: parseFloat(price),
            description,
            pictures: {
              createMany: {
                data: pictures,
                skipDuplicates: true,
              },
            },
          },
        },
      },
    });

    res.status(201).json(newStore);
  } catch (err) {
    serverError(res, err);
  }
};

export const updateStore = async (req, res) => {
  try {
    const { token } = req.headers;
    let { newData, pictures } = req.body;

    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) return res.status(404).end("User does not exist");

    const store = await prisma.store.findUnique({
      where: {
        id: req.params.id,
      },
      select: {
        ownerId: true,
        id: true,
      },
    });

    if (store.ownerId !== user.id) return res.status(403).end("Access Denied.");
    const existingStores = await prisma.store.findMany({
      where: {
        name: newData.name,
      },
    });

    for (const existingStore of existingStores) {
      if (existingStore.id !== store.id)
        return res.status(400).end("Store with this name exists");
      else if (existingStore.pictures) {
        for (const picture of existingStore.pictures) {
          const url = path.join(__dirname, "../images/", picture.fileName);
          await fs.rm(url);
        }
      }
    }
    if (pictures && pictures.length) {
      pictures = await storeImages(req, newData.name, pictures);
      console.log(pictures);
    }
    const updatedStore = await prisma.store.update({
      where: {
        id: store.id,
      },
      data: {
        ...newData,
        pictures: {
          createMany: {
            data: pictures,
            skipDuplicates: true,
          },
        },
      },
    });

    res.status(200).json(updatedStore);
  } catch (err) {
    return serverError(res, err);
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { token } = req.headers;
    const { newData } = req.body;
    let { pictures } = req.body;
    const { id } = req.params;

    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) return res.status(404).end("User does not exist");

    const product = await prisma.product.findUnique({
      where: {
        id,
      },
      include: {
        store: {
          select: {
            ownerId: true,
          },
        },
      },
    });
    console.log(id, product);
    if (product.store.ownerId !== user.id)
      return res.status(403).end("Access Denied.");

    const existingProducts = await prisma.product.findMany({
      where: {
        name: newData.name,
      },
    });

    for (const existingProduct of existingProducts) {
      if (existingProduct.id !== product.id)
        return res.status(400).end("Product with this name exists");
      else if (existingProduct.pictures) {
        for (const picture of existingProduct.pictures) {
          const url = path.join(__dirname, "../images/", picture.fileName);
          await fs.rm(url);
        }
      }
    }

    if (pictures && pictures.length) {
      pictures = await storeImages(req, newData.name, pictures);
      console.log(pictures);
    }

    const upDatedProduct = await prisma.product.update({
      where: {
        id: product.id,
      },
      data: {
        ...newData,
        pictures: {
          createMany: {
            data: pictures,
            skipDuplicates: true,
          },
        },
      },
    });

    res.status(200).json(upDatedProduct);
  } catch (err) {
    return serverError(res, err);
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { token } = req.headers;

    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      include: {
        stores: {
          select: {
            pictures: true,
            products: {
              select: {
                pictures: true,
              },
            },
          },
        },
      },
    });

    if (!user) return res.status(400).end("User does not exist. Cannot delete");

    for (const store of user.stores) {
      for (const picture of store.pictures) {
        const url = path.join(__dirname, "../images/", picture.fileName);
        await fs.rm(url);
      }
      for (const product of store.products) {
        for (const picture of product.pictures) {
          const url = path.join(__dirname, "../images/", picture.fileName);
          await fs.rm(url);
        }
      }
    }

    await prisma.user.delete({
      where: {
        id: user.id,
      },
    });

    res.status(204).json({ success: true });
  } catch (err) {
    return serverError(res, err);
  }
};

export const deleteStore = async (req, res) => {
  try {
    const { token } = req.headers;
    const { id } = req.params;

    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) return res.status(403).end("Access Denied");

    const store = await prisma.store.findUnique({
      where: {
        id,
      },
      include: {
        pictures: true,
        products: {
          select: {
            pictures: true,
          },
        },
      },
    });

    if (!store) return res.status(404).end("Store does not exist");
    for (const picture of store.pictures) {
      const url = path.join(__dirname, "../images/", picture.fileName);
      await fs.rm(url);
    }
    for (const product of store.products) {
      for (const picture of product.pictures) {
        const url = path.join(__dirname, "../images/", picture.fileName);
        await fs.rm(url);
      }
    }

    if (store.ownerId !== user.id) return res.status(403).end("Access denied");

    await prisma.store.delete({
      where: {
        id,
      },
    });

    return res.status(204).json({ success: true });
  } catch (err) {
    return serverError(res, err);
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { token } = req.headers;
    const { id } = req.params;

    const decodedToken = validate(token);

    const user = await prisma.user.findUnique({
      where: {
        id: decodedToken.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) return res.status(403).end("Access Denied");

    const product = await prisma.product.findUnique({
      where: {
        id,
      },
      include: {
        pictures: true,
      },
    });

    if (!product) return res.status(404).end("Product does not exist");
    for (const picture of product.pictures) {
      const url = path.join(__dirname, "../images/", picture.fileName);
      await fs.rm(url);
    }
    const store = await prisma.store.findUnique({
      where: {
        id: product.storeId,
      },
      select: {
        ownerId: true,
      },
    });

    if (!store) return res.status(404).end("Store does not exist");

    if (store.ownerId !== user.id) return res.status(403).end("ACcess denied");

    await prisma.product.delete({
      where: {
        id,
      },
    });

    return res.status(204).json({ success: true });
  } catch (err) {
    return serverError(res, err);
  }
};
