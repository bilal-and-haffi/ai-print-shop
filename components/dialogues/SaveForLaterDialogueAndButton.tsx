"use client";

import { Button } from "../ui/button";
import {
    DialogHeader,
    DialogFooter,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useState } from "react";
import { Bookmark } from "lucide-react";

export function SaveForLaterDialogueAndButton({
    link,
    className,
}: {
    link: string;
    className?: string;
}) {
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [emailValue, setEmailValue] = useState("");
    const [isSending, setIsSending] = useState(false);

    async function onClickSend() {
        if (!emailValue.trim() || isSending) return;
        setIsSending(true);
        try {
            const response = await fetch("/api/save-for-later", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: emailValue.trim(),
                    path: link,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                toast({
                    title: "Couldn't send email",
                    description: data.error ?? "Please try again.",
                    variant: "destructive",
                });
                return;
            }
            toast({
                title: "Email sent :)",
                duration: 1200,
            });
            setEmailValue("");
            setOpen(false);
        } catch (error) {
            console.error({ msg: "Save for later failed", error });
            toast({
                title: "Couldn't send email",
                description: "Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsSending(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    aria-label="Save for later"
                    title="Save for later"
                    className={className}
                >
                    <Bookmark
                        aria-hidden
                        className="h-5 w-5"
                        strokeWidth={1.75}
                    />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Save for later</DialogTitle>
                    <DialogDescription>
                        We will send you an email with a link to resume your
                        purchase later.
                    </DialogDescription>
                </DialogHeader>
                <Input
                    placeholder="Email"
                    aria-label="Email"
                    autoComplete="email"
                    value={emailValue}
                    onChange={(e) => setEmailValue(e.target.value)}
                    type="email"
                />
                <DialogFooter>
                    <Button
                        onClick={onClickSend}
                        disabled={!emailValue.trim() || isSending}
                    >
                        {isSending ? "Sending..." : "Send"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
