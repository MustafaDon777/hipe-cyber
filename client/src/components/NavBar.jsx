import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Shield, X } from 'lucide-react';
import { useCurrentUserData } from '../hooks/useCurrentUserData';

function NavBar({children}){
    const { currentUserData } = useCurrentUserData();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuId = useId();
    const navRef = useRef(null);
    const menuButtonRef = useRef(null);

    // While the phone menu is open, Escape or a click outside the header closes it.
    useEffect(() => {
        if (!menuOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
            }
        };
        const handlePointerDown = (event) => {
            if (!navRef.current?.contains(event.target)) setMenuOpen(false);
        };

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('pointerdown', handlePointerDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('pointerdown', handlePointerDown);
        };
    }, [menuOpen]);

    // Close the menu once a link or button inside it is picked. The item's own
    // onClick (e.g. sign out) has already run by the time this bubbles up.
    const handleMenuClick = (event) => {
        if (event.target.closest('a, button')) setMenuOpen(false);
    };

    return(
        <>
        <header className="bg-[#09090B] text-[#F9F4F4] fixed top-0 z-50 w-full ">
        <div ref={navRef} className="relative flex justify-between items-center pl-4 pt-4 pr-2 font-SubHeading text-2xl">
           <div className="shrink-0">
               <a href="/">
                    <img
                        src="https://thehipe.org/wp-content/uploads/2025/04/HIPELOGO-filled-white.png"
                        alt="HIPE home"
                        width={100}
                        height={100}
                    />
                </a>
           </div>

           <button
                ref={menuButtonRef}
                type="button"
                className="md:hidden mr-2 p-2 rounded-md hover:text-[#00A6FB] focus-visible:outline-2 focus-visible:outline-[#00A6FB] cursor-pointer"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() => setMenuOpen((open) => !open)}
           >
                {menuOpen ? <X size={32} aria-hidden="true" /> : <Menu size={32} aria-hidden="true" />}
           </button>

           {/* One list for both layouts: a drop-down panel below md, the original inline row from md up.
               The inline row wraps onto a second line when a page passes more links than fit (e.g. Home signed in on a tablet). */}
           <div
                id={menuId}
                onClick={handleMenuClick}
                className={`${menuOpen ? 'flex' : 'hidden'} [&>*]:whitespace-nowrap
                            max-md:absolute max-md:top-full max-md:inset-x-0 max-md:flex-col
                            max-md:max-h-[calc(100dvh-6rem)] max-md:overflow-y-auto
                            max-md:bg-[#09090B] max-md:border-b-2 max-md:border-[#00A6FB] max-md:px-6 max-md:pb-4
                            max-md:[&>*]:py-3 max-md:[&>*]:text-left max-md:[&>*:empty]:hidden
                            md:flex md:flex-wrap md:justify-end md:gap-x-8 md:gap-y-1 md:pr-4`}
           >
            {currentUserData?.user_role === 'admin' && (
                <Link to="/admin" className="text-[#F9F4F4] hover:text-[#00A6FB] flex items-center gap-1">
                    <Shield size={16} />
                    Admin
                </Link>
            )}
            {children}
           </div>
        </div>
        </header>
        </>
    )
}

export default NavBar
