declare namespace JSX {
  type Element = unknown;
  interface IntrinsicElements {
    [elemName: string]: unknown;
  }
}

declare module "react" {
  export type SetStateAction<S> = S | ((prevState: S) => S);
  export type Dispatch<A> = (value: A) => void;
  export type ComponentType<P = Record<string, never>> = (props: P) => JSX.Element;
  export function useState<S>(initialState: S | (() => S)): [S, Dispatch<SetStateAction<S>>];
  export function useEffect(effect: () => void | (() => void) | undefined, deps?: readonly unknown[]): void;
  export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
  const React: {
    StrictMode: ComponentType<{ children?: unknown }>;
  };
  export default React;
}

declare module "react/jsx-runtime" {
  export const jsx: unknown;
  export const jsxs: unknown;
  export const Fragment: unknown;
}

declare module "react-dom/client" {
  export interface Root {
    render(children: unknown): void;
  }
  export function createRoot(container: Element | DocumentFragment): Root;
}
