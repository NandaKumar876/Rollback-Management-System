import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
test("register, provision a feature, and watch the checkout demo recover",async({page})=>{
 await page.goto("/register");
 await page.getByLabel("Full name").fill("Browser operator");await page.getByLabel("Email",{exact:true}).fill(randomUUID()+"@example.test");
 await page.getByLabel("Password").fill(randomUUID());await page.getByRole("button",{name:"Create account"}).click();
 await page.getByLabel("Workspace name").fill("Browser lab");await page.getByRole("button",{name:"Create workspace"}).click();
 await page.getByLabel("Project name").fill("Checkout");await page.getByRole("button",{name:"Create project"}).click();
 await page.getByLabel("Environment name").fill("Test");await page.getByRole("button",{name:"Create environment"}).click();
 await expect(page.getByRole("heading",{name:"Release overview"})).toBeVisible();
 await page.getByRole("link",{name:"Feature flags",exact:true}).click();await page.getByRole("link",{name:"Create flag"}).click();
 await page.getByLabel("Feature name").fill("Checkout flow");await page.getByLabel("Unique key").fill("checkout-flow");
 await page.getByRole("button",{name:"Create feature flag"}).click();await expect(page.getByRole("heading",{name:"Checkout flow"})).toBeVisible();
 await page.getByRole("link",{name:"Demo playground",exact:true}).click();await page.getByRole("button",{name:"Start guided demo"}).click();
 await expect(page.getByText("SDK and worker verified recovery")).toBeVisible({timeout:90000});
 await page.getByRole("link",{name:"View incident"}).click();await expect(page.getByRole("heading",{name:"Incident timeline"})).toBeVisible();
 await expect(page.getByText(/fresh traffic on the restored version/i)).toBeVisible();
});
