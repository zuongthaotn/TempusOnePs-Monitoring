export default function Sidebar() {
    return (
        <aside className="w-64 bg-gray-800 min-h-screen p-6">
            <h1 className="text-2xl font-bold mb-8">Admin</h1>

            <nav className="space-y-4">
                <a className="block hover:text-white">Dashboard</a>
                <a className="block hover:text-white">Users</a>
                <a className="block hover:text-white">Reports</a>
                <a className="block hover:text-white">Settings</a>
            </nav>
        </aside>
    );
}