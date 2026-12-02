import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { SignedIn, SignedOut, useClerk } from "@clerk/clerk-react";
import { Menu, Shield, X } from "lucide-react";
import { useCurrentUserData } from "../hooks/useCurrentUserData";

const LINKS = [
    { to: "/events", label: "Events" },
    { to: "/opportunities", label: "Opportunities" },
    { to: "/roadmaps", label: "Roadmaps" },
    { to: "/learn", label: "Learn" },
    { to: "/news", label: "News" },
    { to: "/forum", label: "Forum" },
];

const linkClass = ({ isActive }) =>
    `font-Text text-lg transition ${isActive ? "text-[#00A6FB]" : "text-[#D1D5DB] hover:text-[#F9F4F4]"}`;

function NavBar() {
    const { currentUserData } = useCurrentUserData();
    const { signOut } = useClerk();
    const navigate = useNavigate();
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const isAdmin = currentUserData?.user_role === "admin";

    useEffect(() => setOpen(false), [location.pathname]);

    const handleSignOut = async () => {
        try {
            await signOut();
            navigate("/");
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    return (
        <header className="fixed top-0 z-50 w-full border-b border-white/10 bg-[#09090B]/85 backdrop-blur">
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
                <Link to="/" className="flex items-center gap-3" aria-label="HIPE Cyber home">
                    <img src="https://thehipe.org/wp-content/uploads/2025/04/HIPELOGO-filled-white.png" alt="" width={56} height={56} className="h-9 w-auto" />
                    <span className="font-SubHeading text-lg tracking-wide text-[#F9F4F4]">HIPE CYBER</span>
                </Link>

                <div className="hidden items-center gap-6 lg:flex">
                    {LINKS.map((l) => <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>)}
                </div>

                <div className="hidden items-center gap-4 lg:flex">
                    {isAdmin && (
                        <NavLink to="/admin" className={linkClass}>
                            <span className="inline-flex items-center gap-1"><Shield size={16} />Admin</span>
                        </NavLink>
                    )}
                    <SignedIn>
                        <NavLink to="/profile" className={linkClass}>Profile</NavLink>
                        <button onClick={handleSignOut} className="font-Text text-lg text-[#D1D5DB] hover:text-[#F9F4F4] cursor-pointer">Sign out</button>
                    </SignedIn>
                    <SignedOut>
                        <Link to="/sign-in" className="font-Text text-lg text-[#D1D5DB] hover:text-[#F9F4F4]">Sign in</Link>
                        <Link to="/sign-up" className="rounded-full bg-[#00A6FB] px-4 py-1.5 font-SubHeading text-[#09090B] transition hover:bg-[#38BDF8]">Join</Link>
                    </SignedOut>
                </div>

                <button
                    onClick={() => setOpen((o) => !o)}
                    className="rounded-lg p-2 text-[#F9F4F4] lg:hidden"
                    aria-expanded={open}
                    aria-controls="mobile-menu"
                    aria-label={open ? "Close menu" : "Open menu"}
                >
                    {open ? <X size={24} /> : <Menu size={24} />}
                </button>
            </nav>

            {open && (
                <div id="mobile-menu" className="border-t border-white/10 bg-[#09090B] px-4 pb-6 pt-2 lg:hidden">
                    <div className="flex flex-col gap-1">
                        {LINKS.map((l) => (
                            <NavLink key={l.to} to={l.to} className={({ isActive }) => `rounded-lg px-3 py-3 font-Text text-lg ${isActive ? "bg-white/5 text-[#00A6FB]" : "text-[#D1D5DB]"}`}>
                                {l.label}
                            </NavLink>
                        ))}
                        {isAdmin && <NavLink to="/admin" className="rounded-lg px-3 py-3 font-Text text-lg text-[#D1D5DB]">Admin</NavLink>}
                        <SignedIn>
                            <NavLink to="/profile" className="rounded-lg px-3 py-3 font-Text text-lg text-[#D1D5DB]">Profile</NavLink>
                            <button onClick={handleSignOut} className="rounded-lg px-3 py-3 text-left font-Text text-lg text-[#D1D5DB]">Sign out</button>
                        </SignedIn>
                        <SignedOut>
                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <Link to="/sign-in" className="rounded-full border border-white/15 py-2.5 text-center font-Text text-[#F9F4F4]">Sign in</Link>
                                <Link to="/sign-up" className="rounded-full bg-[#00A6FB] py-2.5 text-center font-SubHeading text-[#09090B]">Join</Link>
                            </div>
                        </SignedOut>
                    </div>
                </div>
            )}
        </header>
    );
}

export default NavBar;
