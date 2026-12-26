import { PageShell } from "@/components/PageShell";
import { ProgressBar } from "@/components/loading/ProgressBar";

export default function Loading() {
    return (
        <PageShell>
            <p>Please wait</p>
            <ProgressBar estimatedTimeInMs={5000} />
            <p>Your products are being created!</p>
        </PageShell>
    );
}
