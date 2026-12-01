/** @type {import('next').NextConfig} */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseImageUrl = supabaseUrl ? new URL(supabaseUrl) : null;

const nextConfig = {
  images: {
    remotePatterns: supabaseImageUrl
      ? [{
          protocol: supabaseImageUrl.protocol.slice(0, -1),
          hostname: supabaseImageUrl.hostname,
          port: supabaseImageUrl.port,
          pathname: "/storage/v1/object/public/imagenes/**",
          search: "",
        }]
      : [],
  },
};

export default nextConfig;
