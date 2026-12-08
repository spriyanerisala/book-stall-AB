import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import { requireAdmin } from "../../../../lib/auth";


export async function GET() {
try {
const { error } = await requireAdmin();

if (error) {
return NextResponse.json(
{ message: error },
{ status: 403 }
);
}

const db = await connectDB();

const [[bookStats]] = await db.execute(
"SELECT COUNT(*) AS totalBooks FROM books WHERE isActive = TRUE"
);

const [[userStats]] = await db.execute(
"SELECT COUNT(*) AS totalUsers FROM users WHERE role = 'user'"
);

return NextResponse.json({
statistics: {
totalBooks: Number(bookStats.totalBooks),
totalUsers: Number(userStats.totalUsers),
totalOrders: 0,
totalRevenue: 0,
},
});

} catch (error) {
console.error("Dashboard Error:", error);

return NextResponse.json(
{ message: "Unable to fetch dashboard statistics" },
{ status: 500 }
);
}
}