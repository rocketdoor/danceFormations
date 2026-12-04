import { modalBackdropColor, modalBackdropZIndex, modalContentZIndex } from "../constants";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
}

export default function Modal({ isOpen, onClose, children }: ModalProps) {
    /*backdrop*/
    if (!isOpen)
        return null;
    else
        return (
            <div style={{ position: 'fixed', top: 0, bottom: 0, left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: modalBackdropColor, zIndex: modalBackdropZIndex }}
                onClick={(e) => {
                    e.stopPropagation();
                    onClose()
                }}>
                <div style={{ zIndex: modalContentZIndex }} onClick={(e) => e.stopPropagation()}>
                    {children}
                </div>
            </div>
        )
}