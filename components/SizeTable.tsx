import { CHEST_SIZES } from "@/lib/printify/sizing";

export function SizeTable() {
    return (
        <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground">
                <tr>
                    <th className="py-2 font-normal">Size</th>
                    <th className="py-2 font-normal">To fit chest (in)</th>
                    <th className="py-2 font-normal">cm</th>
                </tr>
            </thead>
            <tbody>
                {CHEST_SIZES.map(({ size, inches, cm }) => (
                    <tr key={size} className="border-t border-line">
                        <th scope="row" className="py-2.5 font-medium">
                            {size}
                        </th>
                        <td className="py-2.5 tabular-nums">{inches}</td>
                        <td className="py-2.5 tabular-nums">{cm}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
