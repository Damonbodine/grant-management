import { query, mutation, internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { getActiveUser, getCurrentUser as getAuthUser, requireRole, writeAuditLog } from "./helpers";

export const listUsers = query({
  args: {
    role: v.optional(v.union(v.literal("Admin"), v.literal("GrantManager"), v.literal("GrantWriter"), v.literal("FinanceUser"))),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    if (!(await getActiveUser(ctx))) return [];
    if (args.role !== undefined) {
      let q = ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", args.role!));
      const results = await q.collect();
      if (args.isActive !== undefined) {
        return results.filter((u) => u.isActive === args.isActive);
      }
      return results;
    }
    const all = await ctx.db.query("users").order("desc").collect();
    if (args.isActive !== undefined) {
      return all.filter((u) => u.isActive === args.isActive);
    }
    return all;
  },
});

export const getUser = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    if (!(await getActiveUser(ctx))) throw new Error("UNAUTHORIZED");
    return await ctx.db.get(args.id);
  },
});

export const getCurrentUserRecord = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

export const updateUser = mutation({
  args: {
    id: v.id("users"),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    role: v.optional(v.union(v.literal("Admin"), v.literal("GrantManager"), v.literal("GrantWriter"), v.literal("FinanceUser"))),
    title: v.optional(v.string()),
    department: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Throws unless the caller is an active user.
    const caller = await getAuthUser(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("NOT_FOUND");
    const isAdmin = caller.role === "Admin";
    // Only an Admin can edit other people, or change anyone's role or activation.
    if (caller._id !== args.id && !isAdmin) throw new Error("FORBIDDEN");
    if ((args.role !== undefined || args.isActive !== undefined) && !isAdmin) throw new Error("FORBIDDEN");
    if (
      caller._id === args.id &&
      ((args.role !== undefined && args.role !== "Admin") || args.isActive === false)
    ) {
      throw new Error("You can't remove your own admin access");
    }
    const { id, ...fields } = args;
    const updates = Object.fromEntries(
      Object.entries(fields).filter(([_, v]) => v !== undefined)
    );
    await ctx.db.patch(id, { ...updates, updatedAt: Date.now() });
    await writeAuditLog(ctx, caller._id, "Update", "users", id, `Updated user`);
  },
});

export const deleteUser = mutation({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const caller = await requireRole(ctx, ["Admin"]);
    if (caller._id === args.id) throw new Error("You can't deactivate yourself");
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("NOT_FOUND");
    await ctx.db.patch(args.id, { isActive: false, updatedAt: Date.now() });
    await writeAuditLog(ctx, caller._id, "Delete", "users", args.id, `Deactivated user ${existing.email}`);
  },
});

// Alias for getCurrentUserRecord for backward compatibility
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});

// Creates the signed-in user's own record on first sign-in. Identity comes from
// the verified Clerk session, never from the browser. New accounts are inactive
// Grant Writers until an Admin activates them on the Users page.
export const getOrCreateUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("UNAUTHORIZED");
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (existing) return existing;
    const now = Date.now();
    const id = await ctx.db.insert("users", {
      clerkId: identity.subject,
      name: identity.name ?? identity.givenName ?? identity.email ?? "New user",
      email: identity.email ?? "",
      avatarUrl: identity.pictureUrl ?? undefined,
      role: "GrantWriter",
      isActive: false,
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.get(id);
  },
});

// Lets AI actions (which can't read the database directly) check the caller.
// Returns the active caller's id and role, or null.
export const getActiveCaller = internalQuery({
  args: {},
  handler: async (ctx) => {
    const user = await getActiveUser(ctx);
    return user ? { _id: user._id, role: user.role } : null;
  },
});

// Bootstrap the first Admin in a fresh deployment. Not callable from the
// browser; run it from the Convex CLI after that person has signed in once:
//   npx convex run users:activateAdmin '{"email":"admin@example.org"}' --prod
export const activateAdmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const matches = (await ctx.db.query("users").take(1000)).filter(
      (u) => u.email.toLowerCase() === args.email.toLowerCase()
    );
    if (matches.length !== 1) {
      throw new Error(`Expected one user with that email, found ${matches.length}`);
    }
    await ctx.db.patch(matches[0]._id, { role: "Admin", isActive: true, updatedAt: Date.now() });
    return matches[0]._id;
  },
});
