import type { Component, ComponentType } from "react";
export declare class DCLogic<P = Record<string, unknown>> {
  constructor(props: P);
  props: P;
  state: Record<string, unknown>;
  setState(update: Record<string, unknown> | ((prev: Record<string, unknown>) => Record<string, unknown>), cb?: () => void): void;
}
export declare class DCHost<P = Record<string, unknown>> extends Component<{
  Logic: new (props: P) => DCLogic<P>;
  Template: ComponentType<{ v: Record<string, unknown> }>;
  logicProps: P;
}> {}
export declare function css(str: string): Record<string, string>;
