"use client";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

const formSchema = z.object({
    email: z.string().email().optional().or(z.literal("")),
    message: z.string().trim().min(1, "Please enter your message"),
});

export function ContactForm() {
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
                    title: "Sorry, we couldn't send your message",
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
                title: "Sorry, we couldn't send your message",
                description:
                    "Please try again, or email customer-service@ai-print-shop.com.",
                variant: "destructive",
            });
            return;
        }

        toast({
            title: "Message sent",
            duration: 4000,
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
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Your email</FormLabel>
                                <FormControl>
                                    <Input
                                        type="email"
                                        autoComplete="email"
                                        placeholder="Email, if you'd like a reply"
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
                                <FormLabel>Message</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder="Enter your message here..."
                                        {...field}
                                        className="h-40 resize-none"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button className="h-11 w-full" type="submit">
                        Send message
                    </Button>
                </form>
            </Form>
        </div>
    );
}
