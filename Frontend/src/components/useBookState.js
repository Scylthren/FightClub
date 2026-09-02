import { useReducer } from "react";

const initial = { status: "closed", channelId: null, pageIndex: 0 };

function reducer(state, action) {
  switch (action.type) {
    case "OPEN":
      return { ...state, status: "toc" };
    case "CLOSE":
      return initial;
    case "GO_CHANNEL":
      return { status: "page", channelId: action.channelId, pageIndex: 0 };
    case "TURN_PAGE": {
      return { ...state, pageIndex: state.pageIndex + action.dir };
    }
    case "RESTORE":
      // used to hydrate state from a URL param on load/refresh
      return { status: "page", channelId: action.channelId, pageIndex: action.pageIndex ?? 0 };
    default:
      return state;
  }
}

export function useBookState() {
  return useReducer(reducer, initial);
}
