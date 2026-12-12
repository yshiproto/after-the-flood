type Props = Readonly<{ onNewGame: () => void }>;

export function LoadErrorNotice({ onNewGame }: Props) {
	return (
		<dialog
			ref={(dialog) => {
				if (dialog && !dialog.open) dialog.showModal();
			}}
			className="confirm-dialog"
			aria-labelledby="load-error-heading"
			onClose={onNewGame}
		>
			<h2 id="load-error-heading">Save could not be loaded</h2>
			<p>The saved campaign is damaged or from another version, so it cannot be resumed.</p>
			<form method="dialog" className="dialog-actions">
				<button type="submit" className="primary" autoFocus>
					New game
				</button>
			</form>
		</dialog>
	);
}
