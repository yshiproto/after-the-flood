import { createContext, use, useEffect, useRef, type ReactNode } from "react";

export type OverlayKind = "tutorial" | "help" | "explainer" | "sources";

export type OpenOverlay = (kind: OverlayKind, opener: HTMLElement | null) => void;

export const OverlayOpener = createContext<OpenOverlay | null>(null);

export function useOpenOverlay(): OpenOverlay {
	const open = use(OverlayOpener);
	if (!open) throw new Error("useOpenOverlay needs an OverlayOpener provider");
	return open;
}

export type OverlayProps = Readonly<{
	opener: HTMLElement | null;
	fallbackFocus: () => HTMLElement | null;
	onClose: () => void;
}>;

type Props = OverlayProps &
	Readonly<{
		labelledBy: string;
		className: string;
		children: ReactNode;
	}>;

export function Overlay({ opener, fallbackFocus, onClose, labelledBy, className, children }: Props) {
	const dialog = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const element = dialog.current;
		if (!element) return;
		if (!element.open) element.showModal();
		// WebKit's dialog focusing steps skip buttons, so focus the first control as Chromium and Firefox do.
		if (!element.contains(document.activeElement)) element.querySelector<HTMLElement>("button, a[href]")?.focus();
		return () => (opener?.isConnected ? opener : fallbackFocus())?.focus();
	}, [opener, fallbackFocus]);

	return (
		<dialog ref={dialog} className={`overlay ${className}`} aria-labelledby={labelledBy} onClose={onClose}>
			{children}
		</dialog>
	);
}
