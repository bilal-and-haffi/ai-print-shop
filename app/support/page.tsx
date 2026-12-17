"use client";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { Copy } from "lucide-react";

const formSchema = z.object({
    email: z.string().email().optional().or(z.literal("")),
    message: z.string().trim().min(1, "Please enter your feedback"),
});

async function copyToClipboardWithMeta(value: string) {
    navigator.clipboard.writeText(value);
}

export default function SupportPage() {
    const { toast } = useToast();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            message: "",
        },
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        const { email, message } = values;

        try {
            const response = await fetch("/api/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email || undefined,
                    message,
                }),
            });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                toast({
                    title: "Sorry, we couldn't send your feedback",
                    description:
                        data.error ??
                        "Please try again, or email customer-service@ai-print-shop.com.",
                    variant: "destructive",
                });
                return;
            }
        } catch (error) {
            console.error({ error });
            toast({
                title: "Sorry, we couldn't send your feedback",
                description:
                    "Please try again, or email customer-service@ai-print-shop.com.",
                variant: "destructive",
            });
            return;
        }

        toast({
            title: "Feedback sent :)",
            duration: 1200,
        });

        form.reset();
    }

    return (
        <div className="w-full">
            <Form {...form}>
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                >
                    <FormLabel>Please enter your feedback below</FormLabel>
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input
                                        placeholder="Email (optional)"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Textarea
                                        placeholder="Enter your message here..."
                                        {...field}
                                        className="h-72
                                     resize-none rounded-lg"
                                    />
                                </FormControl>
                                <FormMessage />
                                <FormDescription>
                                    We appreciate any feedback you have for us.
                                </FormDescription>
                            </FormItem>
                        )}
                    />
                    <Button className="w-full" type="submit">
                        Submit
                    </Button>

                    <Button
                        // asChild
                        type="button"
                        className="w-full "
                        onClick={() => {
                            copyToClipboardWithMeta(
                                "customer-service@ai-print-shop.com",
                            );
                            toast({
                                title: "Copied email to clipboard",
                                duration: 1200,
                            });
                        }}
                        variant={"secondary"}
                    >
                        <p className="w-full text-wrap">
                            customer-service@ai-print-shop.com
                        </p>
                        <Copy className="h-4 w-4" />
                    </Button>
                </form>
            </Form>
        </div>
    );
}
