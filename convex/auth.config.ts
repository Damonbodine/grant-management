// Set CLERK_JWT_ISSUER_DOMAIN on each Convex deployment:
//   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.<your-domain> --prod
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
};
