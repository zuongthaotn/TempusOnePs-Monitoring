export default function TableUsers() {
    const users = [
        { name: "Obi Wan Kenobi", side: "Light", role: "Jedi" },
        { name: "Greedo", side: "South", role: "Scumbag" },
        { name: "Darth Vader", side: "Dark", role: "Sith" },
    ];

    return (
        <div className="bg-gray-900 border border-gray-800 rounded shadow">
            <div className="border-b border-gray-800 p-3">
                <h5 className="font-bold uppercase text-gray-600">Table</h5>
            </div>
            <div className="p-5">
                <table className="w-full p-5 text-gray-700">
                    <thead>
                        <tr>
                            <th className="text-left text-gray-600">Name</th>
                            <th className="text-left text-gray-600">Side</th>
                            <th className="text-left text-gray-600">Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u, i) => (
                            <tr key={i}>
                                <td>{u.name}</td>
                                <td>{u.side}</td>
                                <td>{u.role}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="py-2"><a href="#" className="text-white">See More issues...</a></p>
            </div>
        </div>
    );
}