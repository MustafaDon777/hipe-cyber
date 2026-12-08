import { Link } from "react-router-dom";

const COLUMNS = [
    { title: "Explore", links: [["Events", "/events"], ["Opportunities", "/opportunities"], ["Roadmaps", "/roadmaps"], ["Learning Hub", "/learn"], ["CUNY Cyber", "/cuny"], ["Forum", "/forum"]] },
    { title: "Stay informed", links: [["Current news", "/news"], ["Terms of service", "/tos"]] },
];

function Footer() {
    return (
        <footer className="border-t border-white/10 bg-[#09090B] text-[#9CA3AF]">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
                <div>
                    <p className="font-SubHeading text-xl text-[#F9F4F4]">HIPE CYBER</p>
                    <p className="mt-3 max-w-sm font-Text">
                        A cybersecurity community for CUNY students. Events, opportunities, learning resources and news in one place.
                    </p>
                </div>
                {COLUMNS.map((col) => (
                    <div key={col.title}>
                        <p className="font-SubHeading text-sm uppercase tracking-widest text-[#F9F4F4]">{col.title}</p>
                        <ul className="mt-4 space-y-2 font-Text">
                            {col.links.map(([label, to]) => (
                                <li key={to}><Link to={to} className="hover:text-[#00A6FB]">{label}</Link></li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="border-t border-white/10 py-5 text-center font-Text text-sm">
                © {new Date().getFullYear()} HIPE Cyber
            </div>
        </footer>
    );
}

export default Footer;
