import mongoose from "mongoose";
import Bill from "../models/Bill.js";
import Order from "../models/Order.js";
import CashSetup from "../models/CashSetup.js";
import CashTransaction from "../models/CashTransaction.js";

const paymentMethods = ["cash", "card", "online"];

const requestError = (status, message) =>
  Object.assign(new Error(message), { status });

const roundMoney = (amount) => Number(amount.toFixed(2));

const validatePaymentRequest = ({ amount, method, idempotencyKey }) => {
  const paymentAmount = Number(amount);
  if (
    amount === undefined ||
    amount === null ||
    amount === "" ||
    !Number.isFinite(paymentAmount) ||
    paymentAmount <= 0 ||
    Math.abs(paymentAmount - roundMoney(paymentAmount)) > 1e-8
  ) {
    return { error: "Please enter a valid payment amount." };
  }
  if (!paymentMethods.includes(method)) {
    return { error: "Payment method must be cash, card, or online." };
  }
  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim() ||
    idempotencyKey.trim().length > 128
  ) {
    return { error: "A unique idempotency key is required." };
  }
  return { amount: roundMoney(paymentAmount), idempotencyKey: idempotencyKey.trim() };
};

export const recordPayment = async (req, res) => {
  const { billId } = req.params;
  const { amount, method, transactionId, note, idempotencyKey } = req.body;

  if (!mongoose.Types.ObjectId.isValid(billId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid bill ID.",
    });
  }

  const validation = validatePaymentRequest({ amount, method, idempotencyKey });
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const sourceKey = `bill-payment:${billId}:${validation.idempotencyKey}`;

  try {
    if (method === "cash") {
      const setup = await CashSetup.exists({
        restaurantId: req.restaurantId,
      });
      if (!setup) {
        return res.status(409).json({
          success: false,
          message: "Record the one-time opening cash balance before accepting cash payments.",
        });
      }
    }

    const bill = await mongoose.connection.transaction(async (session) => {
      const currentBill = await Bill.findOne({
        _id: billId,
        restaurantId: req.restaurantId,
      }).session(session);

      if (!currentBill) {
        throw requestError(404, "Bill not found.");
      }

      const previousPayment = currentBill.paymentHistory.find(
        (payment) => payment.idempotencyKey === validation.idempotencyKey
      );
      if (previousPayment) {
        if (
          Number(previousPayment.amount) !== validation.amount ||
          previousPayment.method !== method ||
          String(previousPayment.transactionId || "") !==
            String(transactionId || "")
        ) {
          throw requestError(
            409,
            "This idempotency key has already been used for a different payment."
          );
        }
        return currentBill;
      }

      if (
        currentBill.paymentStatus === "refunded" ||
        currentBill.paymentStatus === "partially_refunded"
      ) {
        throw requestError(400, "Cannot accept payment after a refund has been recorded.");
      }

      const remainingBalance = roundMoney(
        currentBill.grandTotal - currentBill.amountPaid
      );
      if (remainingBalance <= 0) {
        throw requestError(400, "This bill has already been fully paid.");
      }
      if (validation.amount > remainingBalance) {
        throw requestError(
          400,
          `Payment exceeds the remaining balance of Rs. ${remainingBalance}.`
        );
      }

      currentBill.paymentHistory.push({
        amount: validation.amount,
        method,
        transactionId: transactionId || "",
        idempotencyKey: validation.idempotencyKey,
        createdBy: req.user._id,
        note: note || "",
        paidAt: new Date(),
      });
      const paymentEvent = currentBill.paymentHistory.at(-1);
      currentBill.amountPaid = roundMoney(
        currentBill.amountPaid + validation.amount
      );
      currentBill.paymentMethod = method;
      await currentBill.save({ session });

      if (method === "cash") {
        await CashTransaction.create(
          [
            {
              restaurantId: req.restaurantId,
              type: "in",
              amount: validation.amount,
              category: "Cash sale",
              description: `Bill ${currentBill.billNumber}`,
              referenceType: "bill_payment",
              referenceId: paymentEvent._id,
              sourceKey,
              createdBy: req.user._id,
              date: paymentEvent.paidAt,
            },
          ],
          { session }
        );
      }

      if (["partially_paid", "paid"].includes(currentBill.paymentStatus)) {
        await Order.findOneAndUpdate(
          {
            _id: currentBill.order,
            restaurantId: req.restaurantId,
          },
          { paymentStatus: currentBill.paymentStatus },
          { session, runValidators: true }
        );
      }

      return currentBill;
    });

    return res.status(200).json({
      success: true,
      message: "Payment recorded successfully.",
      bill,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    if (error.code === 11000) {
      const [existingTransaction, bill] = await Promise.all([
        CashTransaction.findOne({
          restaurantId: req.restaurantId,
          sourceKey,
        }),
        Bill.findOne({ _id: billId, restaurantId: req.restaurantId }),
      ]);
      if (existingTransaction && bill) {
        return res.status(200).json({
          success: true,
          message: "Payment was already recorded.",
          bill,
        });
      }
    }
    console.error("Record Payment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record payment.",
    });
  }
};

export const recordRefund = async (req, res) => {
  const { billId } = req.params;
  const { amount, method, transactionId, note, idempotencyKey } = req.body;

  if (!mongoose.Types.ObjectId.isValid(billId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid bill ID.",
    });
  }
  const validation = validatePaymentRequest({ amount, method, idempotencyKey });
  if (validation.error) {
    return res.status(400).json({
      success: false,
      message: validation.error,
    });
  }

  const sourceKey = `bill-refund:${billId}:${validation.idempotencyKey}`;

  try {
    if (method === "cash") {
      const setup = await CashSetup.exists({
        restaurantId: req.restaurantId,
      });
      if (!setup) {
        return res.status(409).json({
          success: false,
          message: "Opening cash setup is required before recording cash refunds.",
        });
      }
    }

    const bill = await mongoose.connection.transaction(async (session) => {
      const currentBill = await Bill.findOne({
        _id: billId,
        restaurantId: req.restaurantId,
      }).session(session);

      if (!currentBill) {
        throw requestError(404, "Bill not found.");
      }

      const previousRefund = currentBill.refundHistory.find(
        (refund) => refund.idempotencyKey === validation.idempotencyKey
      );
      if (previousRefund) {
        if (
          Number(previousRefund.amount) !== validation.amount ||
          previousRefund.method !== method ||
          String(previousRefund.transactionId || "") !==
            String(transactionId || "")
        ) {
          throw requestError(
            409,
            "This idempotency key has already been used for a different refund."
          );
        }
        return currentBill;
      }
      if (currentBill.paymentHistory.length === 0) {
        throw requestError(409, "This bill has no payment history to refund.");
      }

      const receivedByMethod = currentBill.paymentHistory.reduce(
        (totals, payment) => ({
          ...totals,
          [payment.method]:
            (totals[payment.method] || 0) + Number(payment.amount),
        }),
        {}
      );
      const refundedByMethod = currentBill.refundHistory.reduce(
        (totals, refund) => ({
          ...totals,
          [refund.method]: (totals[refund.method] || 0) + Number(refund.amount),
        }),
        {}
      );
      const refundableForMethod = roundMoney(
        (receivedByMethod[method] || 0) - (refundedByMethod[method] || 0)
      );
      if (validation.amount > refundableForMethod) {
        throw requestError(
          400,
          `Refund exceeds the remaining ${method} payments of Rs. ${refundableForMethod}.`
        );
      }

      currentBill.refundHistory.push({
        amount: validation.amount,
        method,
        transactionId: transactionId || "",
        idempotencyKey: validation.idempotencyKey,
        createdBy: req.user._id,
        note: note || "",
        refundedAt: new Date(),
      });
      const refundEvent = currentBill.refundHistory.at(-1);
      await currentBill.save({ session });

      if (method === "cash") {
        await CashTransaction.create(
          [
            {
              restaurantId: req.restaurantId,
              type: "out",
              amount: validation.amount,
              category: "Cash refund",
              description: `Bill ${currentBill.billNumber}`,
              referenceType: "bill_refund",
              referenceId: refundEvent._id,
              sourceKey,
              createdBy: req.user._id,
              date: refundEvent.refundedAt,
            },
          ],
          { session }
        );
      }

      await Order.findOneAndUpdate(
        {
          _id: currentBill.order,
          restaurantId: req.restaurantId,
        },
        {
          paymentStatus:
            currentBill.paymentStatus === "refunded"
              ? "refunded"
              : "partially_refunded",
        },
        { session, runValidators: true }
      );

      return currentBill;
    });

    return res.status(200).json({
      success: true,
      message: "Refund recorded successfully.",
      bill,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }
    if (error.code === 11000) {
      const [existingTransaction, bill] = await Promise.all([
        CashTransaction.findOne({
          restaurantId: req.restaurantId,
          sourceKey,
        }),
        Bill.findOne({ _id: billId, restaurantId: req.restaurantId }),
      ]);
      if (existingTransaction && bill) {
        return res.status(200).json({
          success: true,
          message: "Refund was already recorded.",
          bill,
        });
      }
    }
    console.error("Record Refund Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record refund.",
    });
  }
};

export const getPaymentHistory = async (req, res) => {
  try {
    const { billId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(billId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID.",
      });
    }

    const bill = await Bill.findOne({
      _id: billId,
      restaurantId: req.restaurantId,
    }).select(
      "billNumber orderNumber customerName grandTotal amountPaid amountRefunded balanceDue paymentStatus paymentHistory refundHistory"
    );

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found.",
      });
    }

    return res.status(200).json({
      success: true,
      billNumber: bill.billNumber,
      orderNumber: bill.orderNumber,
      customerName: bill.customerName,
      grandTotal: bill.grandTotal,
      amountPaid: bill.amountPaid,
      amountRefunded: bill.amountRefunded,
      balanceDue: bill.balanceDue,
      paymentStatus: bill.paymentStatus,
      count: bill.paymentHistory.length,
      paymentHistory: bill.paymentHistory,
      refundHistory: bill.refundHistory,
    });
  } catch (error) {
    console.error("Get Payment History Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment history.",
    });
  }
};
