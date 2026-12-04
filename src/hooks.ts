import { useEffect } from "react";

// passes ref (the bounds of where i should click) and the callback function (what it should do if i DONT click inside it)
export function useClickOutside(ref: React.RefObject<HTMLElement | null>, callback: () => void) {

  // creates an useEffect, a function that reruns whenever the parameters are modified
  useEffect(() => {
    // creates a function INSIDE the useEffect to deal with the event
    function outsideClick(event: PointerEvent) {
      // if the ref is a real element and the click (event.target) wasn't inside it, it runs the callback
      if (ref.current && !ref.current.contains(event.target as Node)) {
        callback();
      }
    }

    // creates a listener for the WHOLE document that tracks clicks (pointerdown), and when it registers it, it runs the function outsideClick
    document.addEventListener('pointerdown', outsideClick);

    // it runs right before the useEffect reruns, or when the component is unmounted, removing the listener
    // this makes so that the listeners don't stack upon each other
    return () => {
      document.removeEventListener('pointerdown', outsideClick);
    };

    // these are the parameters that the useEffect cares about
  }, [ref, callback]);
}