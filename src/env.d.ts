declare module "cloudflare:workers" {
  export const env: {
    ASSETS?: { fetch(input: URL): Promise<Response> };
  };
}
