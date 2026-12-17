import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function PromptConfirmationDialog({
    showConfirmationDialog,
    setShowConfirmationDialog,
    alertReason,
}: {
    showConfirmationDialog: boolean;
    setShowConfirmationDialog: (open: boolean) => void;
    alertReason: string;
}) {
    return (
        <AlertDialog
            open={showConfirmationDialog}
            onOpenChange={setShowConfirmationDialog}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        We can&apos;t generate this prompt
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        <strong>Blocked:</strong> {alertReason} Please edit your
                        prompt to remove copyrighted characters, brands, or
                        restricted content.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Edit prompt</AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
