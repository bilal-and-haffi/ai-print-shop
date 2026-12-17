import { initBotId } from "botid/client/core";

initBotId({
    protect: [
        { path: "/api/images/generate", method: "POST" },
        { path: "/checkout", method: "POST" },
        { path: "/api/save-for-later", method: "POST" },
        { path: "/api/feedback", method: "POST" },
        { path: "/api/products/placement", method: "PUT" },
    ],
});
