/** @type {import('next').NextConfig} */
const nextConfig = {
    // Old steps between the home and product pages. Queries are passed on.
    async redirects() {
        return [
            { source: "/create", destination: "/", permanent: false },
            {
                source: "/image/:imageId",
                destination: "/product/T%20Shirt?imageId=:imageId",
                permanent: false,
            },
        ];
    },
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "images-api.printify.com",
            },
        ],
    },
};

export default nextConfig;
