import Link from "next/link";
import { Button } from "./ui/button";

export function CreateLink({ country }: { country: string }) {
    return (
        <Link href={`/create?country=${country}`}>
            <Button className="w-full">Get started</Button>
        </Link>
    );
}
