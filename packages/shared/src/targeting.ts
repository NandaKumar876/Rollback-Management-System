export interface Context {
  userId: string;
  email?: string;
  country?: string;
  appVersion?: string;
  attributes?: Record<string, string>;
}

export interface Rule { field: string; value: string }

export function matches(context: Context, rules: readonly Rule[]) {
  return rules.every(({field, value}) => {
    switch (field) {
      case "userId": return context.userId === value;
      case "country": return context.country?.toUpperCase() === value.toUpperCase();
      case "emailDomain": return context.email?.split("@").length === 2 &&
        context.email.split("@")[1].toLowerCase() === value.toLowerCase();
      case "appVersion": return context.appVersion === value;
      default: {
        const key = field.slice(5);
        return field.startsWith("attr.") && !!context.attributes &&
          Object.hasOwn(context.attributes, key) && context.attributes[key] === value;
      }
    }
  });
}
