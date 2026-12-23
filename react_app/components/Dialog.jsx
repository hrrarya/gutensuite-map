import { useCallback, useState } from "react";
import Modal from "react-modal";
import { X } from "lucide-react";

/** Shared modal shell. react-modal handles focus trapping, Escape and overlay clicks. */
export default function Dialog({ isOpen, title, onClose, children }) {
	return (
		<Modal
			isOpen={isOpen}
			onRequestClose={onClose}
			contentLabel={title}
			className="gsm-dialog"
			overlayClassName="gsm-overlay"
		>
			<div className="gsm-head">
				<h2>{title}</h2>
				<button type="button" className="gsm-btn is-ghost" aria-label="Close" onClick={onClose}>
					<X size={18} />
				</button>
			</div>
			{children}
		</Modal>
	);
}

/**
 * Promise-based replacement for window.confirm().
 * Render `dialog` once, then `if (await confirm({ title, message, action })) …`.
 */
export function useConfirm() {
	const [request, setRequest] = useState(null);

	const confirm = useCallback(
		(options) => new Promise((resolve) => setRequest({ ...options, resolve })),
		[]
	);

	const close = (answer) => {
		request.resolve(answer);
		setRequest(null);
	};

	const dialog = request && (
		<Dialog isOpen title={request.title} onClose={() => close(false)}>
			<p>{request.message}</p>
			<div className="gsm-inline gsm-dialog-actions">
				<button type="button" className="gsm-btn" onClick={() => close(false)}>Cancel</button>
				<button type="button" className="gsm-btn is-destructive" onClick={() => close(true)}>{request.action}</button>
			</div>
		</Dialog>
	);

	return [confirm, dialog];
}
