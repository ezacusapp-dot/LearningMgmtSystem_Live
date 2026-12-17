// import bcrypt from "bcrypt";
// import {
//   createSchoolRepo,
//   findSchoolByNameRepo,
//   findSchoolByEmailRepo,   // keep if used elsewhere
//   findSchoolByEmailAndRoleRepo, // add this
//   findSchoolByIdRepo,
//   getSchoolsRepo,
//   countSchoolsRepo,
//   updateSchoolRepo,
//   deleteSchoolRepo,
// } from "./school.repository";
// import {
//   getSubscriptionStatusMap,
//   subscriptionWhere,
// } from "@/lib/school-access";

// const SALT_ROUNDS = 10;

// // Helper to exclude password from returned object
// const excludePassword = (school: any) => {
//   if (!school) return school;
//   const { password, ...rest } = school;
//   return rest;
// };

// // CREATE - with password hashing
// // school.service.ts

// export const createSchoolService = async (data: any) => {
//   const existingName = await findSchoolByNameRepo(data.name);
//   if (existingName) throw new Error("School with this name already exists");

//   const existingEmail = await findSchoolByEmailRepo(data.adminEmail);
//   if (existingEmail) throw new Error("School with this admin email already exists");

//   // Hash password
//   const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
  
//   // ✅ ADD THIS LINE – explicitly set role (optional because Prisma default already does it)
//   const createData = { 
//     ...data, 
//     password: hashedPassword,
//     role: "SCHOOL_ADMIN"    // <-- HERE
//   };

//   const created = await createSchoolRepo(createData);
//   return excludePassword(created);
// };

// // GET ALL - automatically exclude password inside controller (we'll do it there too)
// // export const getSchoolsService = async (query: any) => {
// //   const { page, limit, search, region, state, subscription, active } = query;
// //   const skip = (page - 1) * limit;
// //   const where: any = {};

// //   if (search) {
// //     where.OR = [
// //       { name: { contains: search, mode: "insensitive" } },
// //       { adminName: { contains: search, mode: "insensitive" } },
// //       { adminEmail: { contains: search, mode: "insensitive" } },
// //     ];
// //   }
// //   if (region) where.region = region;
// //   if (state) where.state = state;
// //   if (subscription) where.subscription = subscription;
// //   if (typeof active === "boolean") where.active = active;

// //   const total = await countSchoolsRepo(where);
// //   let data = await getSchoolsRepo(where, skip, limit);
// //   // Exclude password from each school (can also be done in repo but here for clarity)
// //   data = data.map(excludePassword);

// //   return {
// //     data,
// //     meta: {
// //       total,
// //       page,
// //       limit,
// //       totalPages: Math.ceil(total / limit),
// //     },
// //   };
// // };

// // // GET BY ID
// // export const getSchoolByIdService = async (id: string) => {
// //   const school = await findSchoolByIdRepo(id);
// //   if (!school) throw new Error("School not found");
// //   return excludePassword(school);
// // };

// export const getSchoolsService = async (query: any) => {
//   const { page, limit, search, region, state, subscription, active } = query;
//   const skip = (page - 1) * limit;
//   const where: any = {};

//   if (search) {
//     where.OR = [
//       { name: { contains: search, mode: "insensitive" } },
//       { adminName: { contains: search, mode: "insensitive" } },
//       { adminEmail: { contains: search, mode: "insensitive" } },
//     ];
//   }
//   if (region) where.region = region;
//   if (state) where.state = state;
//   if (typeof active === "boolean") where.active = active;

//   // subscription filter now uses the real subscriptions, not the old manual field
//   if (subscription) {
//     const sw: any = subscriptionWhere(subscription);
//     where.AND = [...(where.AND ?? []), sw];
//   }

//   const total = await countSchoolsRepo(where);
//   const rows = await getSchoolsRepo(where, skip, limit);

//   const statusMap = await getSubscriptionStatusMap(rows.map((s: any) => s.id));
//   const data = rows.map((s: any) => ({
//     ...excludePassword(s),
//     subscription: statusMap.get(s.id) ?? "expired",
//   }));

//   return {
//     data,
//     meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
//   };
// };

// export const getSchoolByIdService = async (id: string) => {
//   const school = await findSchoolByIdRepo(id);
//   if (!school) throw new Error("School not found");
//   const statusMap = await getSubscriptionStatusMap([id]);
//   return { ...excludePassword(school), subscription: statusMap.get(id) ?? "expired" };
// };

// // UPDATE - with optional password hashing
// export const updateSchoolService = async (id: string, data: any) => {
//   const existing = await findSchoolByIdRepo(id);
//   if (!existing) throw new Error("School not found");

//   if (data.name && data.name !== existing.name) {
//     const nameConflict = await findSchoolByNameRepo(data.name);
//     if (nameConflict) throw new Error("School with this name already exists");
//   }

//   if (data.adminEmail && data.adminEmail !== existing.adminEmail) {
//     const emailConflict = await findSchoolByEmailRepo(data.adminEmail);
//     if (emailConflict) throw new Error("School with this admin email already exists");
//   }

//   // Hash new password if provided
//   let updateData = { ...data };
//   if (updateData.password) {
//     updateData.password = await bcrypt.hash(updateData.password, SALT_ROUNDS);
//   }

//   const updated = await updateSchoolRepo(id, updateData);
//   return excludePassword(updated);
// };

// // DELETE
// export const deleteSchoolService = async (id: string) => {
//   const existing = await findSchoolByIdRepo(id);
//   if (!existing) throw new Error("School not found");
//   return deleteSchoolRepo(id);
// };

// // ✅ LOGIN SERVICE
// // ✅ LOGIN SERVICE with role check
// export const loginSchoolService = async (adminEmail: string, password: string) => {
//   const school = await findSchoolByEmailAndRoleRepo(adminEmail, "SCHOOL_ADMIN");
//   if (!school) throw new Error("Invalid email or password");

//   const isPasswordValid = await bcrypt.compare(password, school.password);
//   if (!isPasswordValid) throw new Error("Invalid email or password");

//   return excludePassword(school);
// };
import bcrypt from "bcrypt";
import {
  createSchoolRepo,
  findSchoolByNameRepo,
  findSchoolByEmailRepo,
  findSchoolByEmailAndRoleRepo,
  findSchoolByIdRepo,
  getSchoolsRepo,
  countSchoolsRepo,
  updateSchoolRepo,
  deleteSchoolRepo,
} from "./school.repository";
import {
  getSubscriptionStatusMap,
  getLatestSubscriptionMap,
  subscriptionWhere,
} from "@/lib/school-access";

const SALT_ROUNDS = 10;

const excludePassword = (school: any) => {
  if (!school) return school;
  const { password, ...rest } = school;
  return rest;
};

// CREATE
export const createSchoolService = async (data: any) => {
  const existingName = await findSchoolByNameRepo(data.name);
  if (existingName) throw new Error("School with this name already exists");

  const existingEmail = await findSchoolByEmailRepo(data.adminEmail);
  if (existingEmail) throw new Error("School with this admin email already exists");

  const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
  const created = await createSchoolRepo({
    ...data,
    password: hashedPassword,
    role: "SCHOOL_ADMIN",
  });
  return excludePassword(created);
};

// GET ALL: subscription status and the latest subscription come from real data
export const getSchoolsService = async (query: any) => {
  const { page, limit, search, region, state, subscription, active } = query;
  const skip = (page - 1) * limit;
  const where: any = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { adminName: { contains: search, mode: "insensitive" } },
      { adminEmail: { contains: search, mode: "insensitive" } },
    ];
  }
  if (region) where.region = region;
  if (state) where.state = state;
  if (typeof active === "boolean") where.active = active;

  if (subscription) {
    where.AND = [...(where.AND ?? []), subscriptionWhere(subscription)];
  }

  const total = await countSchoolsRepo(where);
  const rows = await getSchoolsRepo(where, skip, limit);

  const ids = rows.map((s: any) => s.id);
  const statusMap = await getSubscriptionStatusMap(ids);
  const latestMap = await getLatestSubscriptionMap(ids);

  const data = rows.map((s: any) => ({
    ...excludePassword(s),
    subscription: statusMap.get(s.id) ?? "expired",
    latestSubscription: latestMap.get(s.id) ?? null,
  }));

  return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

// GET BY ID
export const getSchoolByIdService = async (id: string) => {
  const school = await findSchoolByIdRepo(id);
  if (!school) throw new Error("School not found");
  const statusMap = await getSubscriptionStatusMap([id]);
  return { ...excludePassword(school), subscription: statusMap.get(id) ?? "expired" };
};

// UPDATE
export const updateSchoolService = async (id: string, data: any) => {
  const existing = await findSchoolByIdRepo(id);
  if (!existing) throw new Error("School not found");

  if (data.name && data.name !== existing.name) {
    const nameConflict = await findSchoolByNameRepo(data.name);
    if (nameConflict) throw new Error("School with this name already exists");
  }

  if (data.adminEmail && data.adminEmail !== existing.adminEmail) {
    const emailConflict = await findSchoolByEmailRepo(data.adminEmail);
    if (emailConflict) throw new Error("School with this admin email already exists");
  }

  const updateData = { ...data };
  delete updateData.subscription; // status is calculated from real subscriptions now
  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, SALT_ROUNDS);
  }

  const updated = await updateSchoolRepo(id, updateData);
  return excludePassword(updated);
};

// DELETE
export const deleteSchoolService = async (id: string) => {
  const existing = await findSchoolByIdRepo(id);
  if (!existing) throw new Error("School not found");
  return deleteSchoolRepo(id);
};

// LOGIN
export const loginSchoolService = async (adminEmail: string, password: string) => {
  const school = await findSchoolByEmailAndRoleRepo(adminEmail, "SCHOOL_ADMIN");
  if (!school) throw new Error("Invalid email or password");

  const isPasswordValid = await bcrypt.compare(password, school.password);
  if (!isPasswordValid) throw new Error("Invalid email or password");

  return excludePassword(school);
};