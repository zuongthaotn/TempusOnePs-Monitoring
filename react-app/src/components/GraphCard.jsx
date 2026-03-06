export default function GraphCard({ title, children }) {
    return (
        <div className="bg-gray-900 border border-gray-800 rounded shadow">
            <div className="border-b border-gray-800 p-3">
                <h5 className="font-bold uppercase text-gray-600">{title}</h5>
            </div>
            <div className="p-5">
                {children}
            </div>
        </div>
    );
}
