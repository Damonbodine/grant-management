"use client";

import { useEffect } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

// Returns the signed-in user's record (undefined while loading, null while it is
// being created). Creates the record on first sign-in from the verified Clerk
// session; the server ignores anything the browser would send.
export function useUserSync() {
  const { isAuthenticated } = useConvexAuth();
  const getOrCreateUser = useMutation(api.users.getOrCreateUser);
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );

  useEffect(() => {
    if (isAuthenticated && currentUser === null) {
      getOrCreateUser({}).catch(console.error);
    }
  }, [isAuthenticated, currentUser, getOrCreateUser]);

  return currentUser;
}
