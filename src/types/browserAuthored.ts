/** CSS properties whose authored declarations are collected as layout and origin evidence. */
export type AuthoredProperty =
  | 'align-items'
  | 'aspect-ratio'
  | 'background-color'
  | 'border-block-end-color'
  | 'border-block-end-style'
  | 'border-block-end-width'
  | 'border-block-start-color'
  | 'border-block-start-style'
  | 'border-block-start-width'
  | 'border-bottom-color'
  | 'border-bottom-style'
  | 'border-bottom-width'
  | 'border-color'
  | 'border-inline-end-color'
  | 'border-inline-end-style'
  | 'border-inline-end-width'
  | 'border-inline-start-color'
  | 'border-inline-start-style'
  | 'border-inline-start-width'
  | 'border-left-color'
  | 'border-left-style'
  | 'border-left-width'
  | 'border-right-color'
  | 'border-right-style'
  | 'border-right-width'
  | 'border-style'
  | 'border-top-color'
  | 'border-top-style'
  | 'border-top-width'
  | 'border-width'
  | 'color'
  | 'color-scheme'
  | 'flex-basis'
  | 'flex-direction'
  | 'flex-grow'
  | 'flex-shrink'
  | 'flex-wrap'
  | 'gap'
  | 'grid-template-columns'
  | 'height'
  | 'justify-content'
  | 'margin-block-end'
  | 'margin-block-start'
  | 'margin-bottom'
  | 'margin-inline-end'
  | 'margin-inline-start'
  | 'margin-left'
  | 'margin-right'
  | 'margin-top'
  | 'max-width'
  | 'min-width'
  | 'object-fit'
  | 'object-position'
  | 'text-decoration'
  | 'width';

/** A custom property name such as `--width`; custom properties inherit and may reference each other. */
export type CustomPropertyName = `--${string}`;

/** Any property the cascade resolver can decide: a tracked property or a custom property. */
export type CascadeProperty = AuthoredProperty | CustomPropertyName;

/** Selector specificity encoded as `ids * 1_000_000 + classes * 1_000 + types` for direct comparison. */
export type SelectorSpecificity = number;

/** One declaration exactly as a rule or inline style block states it. */
export interface BrowserAuthoredDeclaration {
  readonly important: boolean;
  /** Source order within its declaration block. */
  readonly order: number;
  readonly property: CascadeProperty;
  /** Null when only an unexpandable shorthand, such as one containing `var()`, states the property. */
  readonly value: null | string;
  /** One border component supplied by a shorthand that needs contextual expansion. */
  readonly borderPart?: 'color' | 'style' | 'width';
}

/** One comma-separated selector alternative of a rule with its precomputed specificity. */
interface BrowserAuthoredSelectorPart {
  readonly selector: string;
  readonly specificity: SelectorSpecificity;
}

/** One style rule with the context needed to decide whether and how it takes part in the cascade. */
export interface BrowserAuthoredRule {
  /** True or false when the surrounding conditions are decidable now; null when they are not. */
  readonly applies: boolean | null;
  /** Source-ordered at-rule conditions such as `@media (min-width: 40em)`. */
  readonly conditions: readonly string[];
  readonly declarations: readonly BrowserAuthoredDeclaration[];
  /** Order of the rule's cascade layer; null when the rule is unlayered. */
  readonly layer: null | number;
  /** False when the layer ordering cannot be established, such as nested or anonymous layers. */
  readonly layerResolvable: boolean;
  readonly parts: readonly BrowserAuthoredSelectorPart[];
}

/** A selector alternative that matched an element, referencing its rule by position. */
export interface BrowserAuthoredMatch {
  readonly ruleIndex: number;
  readonly specificity: SelectorSpecificity;
}

/** Browser-local snapshot of every inspectable author rule of the current document. */
export interface BrowserAuthoredIndex {
  readonly colorSchemeVariants: readonly ('dark' | 'light')[];
  /** True when an applicable stylesheet could neither be read nor shown to be free of style rules. */
  readonly hasInaccessibleSheet: boolean;
  readonly layerCount: number;
  /** Precomputed matches for a bulk sweep; null when elements are matched one at a time. */
  readonly matches: null | WeakMap<Element, readonly BrowserAuthoredMatch[]>;
  /** Custom properties registered through `@property`, whose syntax and inheritance are not modeled. */
  readonly registeredProperties: readonly string[];
  readonly rules: readonly BrowserAuthoredRule[];
  /** Addresses of every unreadable stylesheet; null stands for one that cannot be identified. */
  readonly unreadableSheets: readonly (null | string)[];
}

/** The at-rule, layer, and nesting state inherited while walking a stylesheet. */
export interface BrowserAuthoredContext {
  readonly applies: boolean | null;
  readonly conditions: readonly string[];
  readonly layer: null | string;
  readonly layerResolvable: boolean;
  readonly parentSelector: null | string;
}

/** A rule recorded before layer names are mapped to their cascade order. */
type BrowserAuthoredPendingRule = Omit<BrowserAuthoredRule, 'layer'> & {
  readonly layerName: null | string;
};

/** One fact collected while walking stylesheets, in source order. */
export type BrowserAuthoredEntry =
  | { readonly href: null | string; readonly kind: 'inaccessible' }
  | { readonly kind: 'layer'; readonly name: string }
  | { readonly kind: 'registered'; readonly name: string }
  | { readonly kind: 'rule'; readonly rule: BrowserAuthoredPendingRule }
  | { readonly kind: 'scheme'; readonly scheme: 'dark' | 'light' };

/** One declaration competing for a property on one element. */
export interface BrowserAuthoredCandidate {
  readonly conditions: readonly string[];
  /** Source order within the candidate rule or inline declaration block. */
  readonly declarationOrder: number;
  /** True when the declaration is known to apply now; false when it merely might. */
  readonly determinate: boolean;
  readonly important: boolean;
  readonly inline: boolean;
  readonly layer: null | number;
  readonly layerResolvable: boolean;
  readonly order: number;
  readonly specificity: SelectorSpecificity;
  readonly value: null | string;
  /** One border component supplied by a shorthand that needs contextual expansion. */
  readonly borderPart?: 'color' | 'style' | 'width';
}

/** The outcome of resolving the cascade for one property of one element. */
export type BrowserAuthoredResolution =
  | {
      readonly condition: null | string;
      readonly kind: 'value';
      readonly value: string;
      readonly borderPart?: 'color' | 'style' | 'width';
    }
  | { readonly kind: 'none' }
  | { readonly kind: 'unknown' };

/** What a custom property evaluates to on one element, with every condition it depends on. */
export type BrowserCustomPropertyOutcome =
  /** No declaration anywhere up the inheritance chain, so references fall back. */
  | { readonly conditions: readonly string[]; readonly kind: 'value'; readonly value: string }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'unknown' };

/** Everything substituted into one authored color, or why that could not be established. */
export interface BrowserAuthoredScheme {
  readonly failure: 'uninspectable' | 'unresolved' | null;
  /** Each referenced custom property with its winning declared text; null when it is undeclared. */
  readonly links: readonly { readonly name: CustomPropertyName; readonly value: null | string }[];
  /** Literal text fragments that make up the substituted value. */
  readonly texts: readonly string[];
}
