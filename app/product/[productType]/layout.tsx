export default function Layout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex w-full min-w-0 flex-col gap-4 md:w-1/2">
            {children}
        </div>
    );
}
