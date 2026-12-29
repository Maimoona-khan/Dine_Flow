import CashSetup from "../models/CashSetup.js";
import CashTransaction from "../models/CashTransaction.js";
import ExpenseHead from "../models/ExpenseHead.js";

const parseAmount = (value) => {
  const amount = Number(value);
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    Math.abs(amount - Math.round(amount * 100) / 100) > 1e-8
  ) {
    return null;
  }
  return amount;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCashTotals = async (restaurantId) => {
  const [setup, totals] = await Promise.all([
    CashSetup.findOne({ restaurantId }).lean(),
    CashTransaction.aggregate([
      { $match: { restaurantId } },
      {
        $group: {
          _id: "$type",
          amount: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const totalCashIn =
    totals.find((item) => item._id === "in")?.amount || 0;
  const totalCashOut =
    totals.find((item) => item._id === "out")?.amount || 0;

  return {
    setup,
    totalCashIn,
    totalCashOut,
    currentCash:
      setup === null
        ? null
        : Number(
            (setup.openingBalance + totalCashIn - totalCashOut).toFixed(2)
          ),
  };
};

export const getCashSetup = async (req, res) => {
  try {
    const setup = await CashSetup.findOne({
      restaurantId: req.restaurantId,
    }).populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      setup,
      canCreateSetup: req.user.role === "admin",
    });
  } catch (error) {
    console.error("Get Cash Setup Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch opening cash setup.",
    });
  }
};

export const createCashSetup = async (req, res) => {
  try {
    const openingBalance = parseAmount(req.body.openingBalance);
    if (openingBalance === null) {
      return res.status(400).json({
        success: false,
        message: "Opening balance must be a non-negative amount with up to two decimals.",
      });
    }

    const setup = await CashSetup.create({
      restaurantId: req.restaurantId,
      openingBalance,
      createdBy: req.user._id,
      isLocked: true,
    });

    return res.status(201).json({
      success: true,
      message: "Opening cash balance recorded and permanently locked.",
      setup,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Opening cash balance has already been recorded for this restaurant.",
      });
    }
    console.error("Create Cash Setup Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record opening cash balance.",
    });
  }
};

export const getCashDashboard = async (req, res) => {
  try {
    const [cash, recentTransactions] = await Promise.all([
      getCashTotals(req.restaurantId),
      CashTransaction.find({ restaurantId: req.restaurantId })
        .populate("createdBy", "name")
        .sort({ date: -1, _id: -1 })
        .limit(10)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        openingBalance: cash.setup?.openingBalance ?? null,
        setupDate: cash.setup?.setupDate ?? null,
        totalCashIn: cash.totalCashIn,
        totalCashOut: cash.totalCashOut,
        currentCash: cash.currentCash,
        isSetupComplete: Boolean(cash.setup),
        canCreateSetup: req.user.role === "admin",
        recentTransactions,
      },
    });
  } catch (error) {
    console.error("Get Cash Dashboard Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cash dashboard.",
    });
  }
};

export const getCashTransactions = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );
    const filter = { restaurantId: req.restaurantId };

    if (["in", "out"].includes(req.query.type)) {
      filter.type = req.query.type;
    }
    const referenceTypes = [
      "bill_payment",
      "bill_refund",
      "order_payment",
      "expense",
    ];
    const referenceType = referenceTypes.includes(req.query.referenceType)
      ? req.query.referenceType
      : null;
    const excludedReferenceType = referenceTypes.includes(
      req.query.excludeReferenceType
    )
      ? req.query.excludeReferenceType
      : null;

    if (referenceType && excludedReferenceType) {
      filter.referenceType = {
        $eq: referenceType,
        $ne: excludedReferenceType,
      };
    } else if (referenceType) {
      filter.referenceType = referenceType;
    } else if (excludedReferenceType) {
      filter.referenceType = { $ne: excludedReferenceType };
    }
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const search = escapeRegex(req.query.search.trim().slice(0, 100));
      filter.$or = [
        { category: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) {
        const from = new Date(req.query.from);
        if (Number.isNaN(from.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }
        filter.date.$gte = from;
      }
      if (req.query.to) {
        const to = new Date(req.query.to);
        if (Number.isNaN(to.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }
        filter.date.$lte = to;
      }
    }

    const [transactions, total] = await Promise.all([
      CashTransaction.find(filter)
        .populate("createdBy", "name")
        .sort({ date: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CashTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get Cash Transactions Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cash transaction history.",
    });
  }
};

export const getExpenseHeads = async (req, res) => {
  try {
    const [heads, historicalCategories] = await Promise.all([
      ExpenseHead.find({ restaurantId: req.restaurantId })
        .sort({ name: 1 })
        .lean(),
      CashTransaction.distinct("category", {
        restaurantId: req.restaurantId,
        referenceType: "expense",
      }),
    ]);

    const knownNames = new Set(
      heads.map((head) => head.name.toLocaleLowerCase())
    );
    const legacyHeads = historicalCategories
      .filter((name) => !knownNames.has(name.toLocaleLowerCase()))
      .map((name) => ({ name, isHistorical: true }));

    return res.status(200).json({
      success: true,
      heads: [...heads, ...legacyHeads].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    });
  } catch (error) {
    console.error("Get Expense Heads Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch expense heads.",
    });
  }
};

export const createExpenseHead = async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Expense head name is required and must be 80 characters or fewer.",
      });
    }

    const head = await ExpenseHead.create({
      restaurantId: req.restaurantId,
      name,
    });

    return res.status(201).json({
      success: true,
      message: "Expense head created successfully.",
      head,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An expense head with this name already exists.",
      });
    }
    console.error("Create Expense Head Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create expense head.",
    });
  }
};

export const getExpenseReport = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    );

    const [totalsResult, byHead] = await Promise.all([
      CashTransaction.aggregate([
        {
          $match: {
            restaurantId: req.restaurantId,
            referenceType: "expense",
          },
        },
        {
          $group: {
            _id: null,
            today: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $gte: ["$date", todayStart] },
                      { $lt: ["$date", tomorrowStart] },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },
            thisMonth: {
              $sum: {
                $cond: [{ $gte: ["$date", monthStart] }, "$amount", 0],
              },
            },
            allTime: { $sum: "$amount" },
          },
        },
      ]),
      CashTransaction.aggregate([
        {
          $match: {
            restaurantId: req.restaurantId,
            referenceType: "expense",
          },
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1, _id: 1 } },
      ]),
    ]);

    const totals = totalsResult[0] || { today: 0, thisMonth: 0, allTime: 0 };
    return res.status(200).json({
      success: true,
      totals,
      byHead: byHead.map((item) => ({
        name: item._id,
        total: item.total,
        count: item.count,
      })),
    });
  } catch (error) {
    console.error("Get Expense Report Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch expense report.",
    });
  }
};

export const createCashExpense = async (req, res) => {
  const { amount: rawAmount, category, description, idempotencyKey } = req.body;
  const amount = parseAmount(rawAmount);
  const normalizedCategory =
    typeof category === "string" ? category.trim() : "";
  const normalizedDescription =
    typeof description === "string" ? description.trim() : "";
  const normalizedKey =
    typeof idempotencyKey === "string" ? idempotencyKey.trim() : "";

  try {
    if (amount === null || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Expense amount must be greater than zero with up to two decimals.",
      });
    }
    if (
      !normalizedCategory ||
      normalizedCategory.length > 80
    ) {
      return res.status(400).json({
        success: false,
        message: "Expense category is required and must be 80 characters or fewer.",
      });
    }
    if (
      !normalizedKey ||
      normalizedKey.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "A unique idempotency key is required.",
      });
    }

    const setup = await CashSetup.exists({ restaurantId: req.restaurantId });
    if (!setup) {
      return res.status(409).json({
        success: false,
        message: "Record the one-time opening cash balance before adding expenses.",
      });
    }

    const sourceKey = `expense:${normalizedKey}`;
    const existing = await CashTransaction.findOne({
      restaurantId: req.restaurantId,
      sourceKey,
    });
    if (existing) {
      if (
        existing.amount !== amount ||
        existing.category !== normalizedCategory ||
        existing.description !== normalizedDescription
      ) {
        return res.status(409).json({
          success: false,
          message: "This idempotency key has already been used for a different expense.",
        });
      }
      return res.status(200).json({
        success: true,
        message: "Expense was already recorded.",
        transaction: existing,
      });
    }

    const transaction = await CashTransaction.create({
      restaurantId: req.restaurantId,
      type: "out",
      amount,
      category: normalizedCategory,
      description: normalizedDescription,
      referenceType: "expense",
      sourceKey,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Cash expense recorded successfully.",
      transaction,
    });
  } catch (error) {
    if (error.code === 11000) {
      const transaction = await CashTransaction.findOne({
        restaurantId: req.restaurantId,
        sourceKey: `expense:${normalizedKey}`,
      });
      if (transaction) {
        if (
          transaction.amount !== amount ||
          transaction.category !== normalizedCategory ||
          transaction.description !== normalizedDescription
        ) {
          return res.status(409).json({
            success: false,
            message: "This idempotency key has already been used for a different expense.",
          });
        }
        return res.status(200).json({
          success: true,
          message: "Expense was already recorded.",
          transaction,
        });
      }
    }
    console.error("Create Cash Expense Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record cash expense.",
    });
  }
};
