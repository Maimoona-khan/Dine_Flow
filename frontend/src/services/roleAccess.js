const accountTypes = [
  { token: "dineflowAdminToken", user: "dineflowAdminUser" },
  { token: "dineflowManagerToken", user: "dineflowManagerUser" },
  { token: "dineflowStaffToken", user: "dineflowStaffUser" },
  { token: "dineflowKitchenHeadToken", user: "dineflowKitchenHeadUser" },
];

export const getCurrentAccessUser = () => {
  for (const account of accountTypes) {
    const token =
      localStorage.getItem(account.token) ||
      sessionStorage.getItem(account.token);
    if (!token) continue;

    if (account.token === "dineflowAdminToken") {
      return { role: "admin" };
    }

    const role = account.token
      .replace("dineflow", "")
      .replace("Token", "")
      .replace("KitchenHead", "kitchen_head")
      .toLowerCase();
    const storedUser =
      localStorage.getItem(account.user) ||
      sessionStorage.getItem(account.user);
    if (!storedUser) return { role };

    try {
      return JSON.parse(storedUser) || { role };
    } catch {
      return { role };
    }
  }
  return null;
};

export const canAccessPage = (page, user = getCurrentAccessUser()) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.accessRole) {
    const permissions = user.accessRole.permissions;
    if (permissions && Object.keys(permissions).length > 0) {
      return permissions[page]?.includes("view") === true;
    }
    return user.accessRole.pages?.includes(page) === true;
  }

  const defaultPages = {
    manager: [
      "dashboard", "menu", "categories", "floors", "orders", "kitchen",
      "billing", "cash", "expenses",
    ],
    staff: ["orders", "kitchen"],
    kitchen_head: ["kitchen"],
    customer: ["orders"],
  };
  return defaultPages[user.role]?.includes(page) === true;
};

export const canAccessAction = (page, action, user = getCurrentAccessUser()) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.accessRole) {
    const permissions = user.accessRole.permissions;
    if (permissions && Object.keys(permissions).length > 0) {
      return permissions[page]?.includes(action) === true;
    }
    return user.accessRole.pages?.includes(page) === true;
  }

  const defaultPages = {
    manager: [
      "dashboard", "menu", "categories", "floors", "orders", "kitchen",
      "billing", "cash", "expenses",
    ],
    staff: ["orders", "kitchen"],
    kitchen_head: ["kitchen"],
    customer: ["orders"],
  };
  return defaultPages[user.role]?.includes(page) === true;
};

export const getFirstAllowedPath = (user = getCurrentAccessUser()) => {
  if (
    user?.role === "kitchen_head" &&
    canAccessAction("kitchen", "view", user)
  ) {
    return "/kitchen-head/dashboard";
  }

  const pages = [
    ["dashboard", "/admin/dashboard"],
    ["menu", "/menu"],
    ["categories", "/categories"],
    ["floors", "/floors"],
    ["staff", "/staff"],
    ["orders", "/orders"],
    ["kitchen", "/kitchen"],
    ["billing", "/billing"],
    ["cash", "/cash"],
    ["expenses", "/expenses"],
  ];
  return pages.find(([page]) => canAccessPage(page, user))?.[1] || null;
};
