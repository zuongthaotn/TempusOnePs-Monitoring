import Navbar from "../components/Navbar";
import StatsCard from "../components/StatsCard";
import TableUsers from "../components/TableUsers";
import GraphCard from "../components/GraphCard";
import LineChart from "../components/charts/LineChart";
import Candlestick from "../components/charts/Candlestick";

export default function Dashboard() {
    return (
        <div className="pt-20">
            <Navbar />

            <div className="container w-full mx-auto">
                <div className="w-full px-4 md:px-0 md:mt-8 mb-16 text-gray-800 leading-normal">

                    {/* Console Content */}
                    <div className="flex flex-wrap">
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="Total Revenue" value="$3249" icon="fa fa-wallet" iconBg="bg-green-600" growthIcon="fas fa-caret-up" growthColor="text-green-500" />
                        </div>
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="Total Users" value="249" icon="fas fa-users" iconBg="bg-pink-600" growthIcon="fas fa-exchange-alt" growthColor="text-pink-500" />
                        </div>
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="New Users" value="2" icon="fas fa-user-plus" iconBg="bg-yellow-600" growthIcon="fas fa-caret-up" growthColor="text-yellow-600" />
                        </div>
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="Server Uptime" value="152 days" icon="fas fa-server" iconBg="bg-blue-600" />
                        </div>
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="To Do List" value="7 tasks" icon="fas fa-tasks" iconBg="bg-indigo-600" />
                        </div>
                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <StatsCard title="Issues" value="3" icon="fas fa-inbox" iconBg="bg-red-600" growthIcon="fas fa-caret-up" growthColor="text-red-500" />
                        </div>
                    </div>

                    <hr className="border-b-2 border-gray-600 my-8 mx-4" />

                    <div className="flex flex-row flex-wrap flex-grow mt-2">
                        <div className="w-full md:w-1/2 p-3">
                            <GraphCard title="Graph">
                                <LineChart />
                            </GraphCard>
                        </div>

                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            <GraphCard title="Graph">
                                <Candlestick />
                            </GraphCard>
                        </div>

                        <div className="w-full md:w-1/2 xl:w-1/3 p-3">
                            {/* Template Card */}
                            <div className="bg-gray-900 border border-gray-800 rounded shadow">
                                <div className="border-b border-gray-800 p-3">
                                    <h5 className="font-bold uppercase text-gray-600">Template</h5>
                                </div>
                                <div className="p-5"></div>
                            </div>
                        </div>

                        <div className="w-full p-3">
                            <TableUsers />
                        </div>
                    </div>
                    {/* /Console Content */}

                </div>
            </div>
        </div>
    );
}