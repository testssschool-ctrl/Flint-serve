import prisma from "../exportPrisma.js";
import jwt from "jsonwebtoken";

const { verify } = jwt;

const validate = (token) => {
  token = token.split(" ")[1];
  const decodedToken = verify(token, process.env.key);
  return decodedToken;
};

export const getCart = async (req, res) => {
  try {
    const { token } = req.headers;
    log(token);
    const decodedToken = validate(token);
    const { userId } = decodedToken;
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) return res.status(403).end("Unauthorised access!");
    const cart = await prisma.cart.findUnique({
      where: {
        userId,
      },
    });
    res.status(200).json();
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};

export const addToCart = async (req, res) => {
  try {
    const { token } = req.headers;
    const decodedToken = validate(token);
    const { userId } = decodedToken;
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) return res.status(403).end("Unauthorised access!");
    const { orderData } = req.params;
    const cart = await prisma.cart.findUnique({
      where: {
        userId,
      },
    });
    if (!cart) {
      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          cart: {
            create: {
              orders: {
                createMany: orderData,
              },
            },
          },
        },
      });
      const cart = await prisma.cart.findUnique({
        where: {
          userId,
        },
      });
      return res.status(200).json(cart);
    }
    const newCart = await prisma.cart.update({
      where: {
        userId,
      },
      data: {
        orders: {
          createMany: orderData,
        },
      },
    });
    res.status(200).json(newCart);
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};

export const placeOrder = async (req, res) => {
  try {
    const { token } = req.headers;
    const { userId } = validate(token);
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    const { orderId } = req.params;
    if (!user) return res.status(403).end("Unauthorised Access!");
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        cart: true,
      },
    });
    if (!order.cart.userId === userId)
      return res.status(403).end("Unauthorised Access");
    return res.status(200).json(
      await prisma.order.update({
        where: {
          id: orderId,
        },
        data: {
          confirm: true,
        },
      })
    );
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};

export const setPaymentStatus = async (req, res) => {
  try {
    const { token } = req.headers;
    const decodedToken = validate(token);
    const { userId } = decodedToken;
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) return res.status(403).end("Unauthorised access!");
    const { orderId } = req.params;
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        cart: true,
      },
    });
    if (!order.cart.userId === userId)
      return res.status(403).end("Unauthorised Access");
    if (order.confirm)
      return res.status(200).json(
        await prisma.order.update({
          where: {
            id: orderId,
          },
          data: {
            paymentStatus: true,
          },
        })
      );
    res.status(400).end("Bad Request");
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};

export const setDeliveryStatus = async (req, res) => {
  try {
    const { token } = req.headers;
    const { orderId } = req.params;
    const { userId } = validate(token);
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) return res.status(403).end("Unauthorised Access");
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        cart: true,
      },
    });
    if (!order.cart.userId === userId)
      return res.status(403).end("Unauthorised Access");
    if (order.confirm && order.paymentStatus) {
      const { productId } = order;
      const product = await prisma.product.findUnique({
        where: {
          id: productId,
        },
      });
      await prisma.product.update({
        where: {
          id: productId,
        },
        data: {
          stock: product.stock - 1,
        },
      });
      return res.status(200).json(
        await prisma.order.update({
          where: {
            id: orderId,
          },
          data: {
            deliveryStatus: true,
          },
        })
      );
    }
    res.status(400).end("Bad Request");
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};
export const cancelOrder = async (req, res) => {
  try {
    const { token } = req.headers;
    const { orderId } = req.params;
    const { userId } = validate(token);
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) return res.status(403).end("Unauthorised Access");
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        cart: true,
      },
    });
    if (!order.cart.userId === userId)
      return res.status(403).end("Unauthorised Access");
    if (!order.deliveryStatus) {
      await prisma.order.delete({
        where: {
          id: orderId,
        },
      });
      return res.status(200).end("Success!");
    }
  } catch (err) {
    console.error(err);
    res.status(500).end("An error occurred.");
  }
};
