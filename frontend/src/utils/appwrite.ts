import { Client, Databases, Storage, ID, Account, OAuthProvider } from "appwrite";
import { Contract, INITIAL_MOCK_CONTRACTS } from "./mockData";

const isBrowser = typeof window !== "undefined";

export interface AppwriteConfig {
  endpoint: string;
  projectId: string;
  databaseId: string;
  collectionId: string;
  bucketId: string;
  geminiApiKey: string;
  backendUrl: string;
}

export const getAppConfig = (): AppwriteConfig => {
  if (!isBrowser) {
    return {
      endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "",
      projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "",
      databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "",
      collectionId: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID || "",
      bucketId: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID || "",
      geminiApiKey: process.env.GEMINI_API_KEY || "",
      backendUrl:
        process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000",
    };
  }

  return {
    endpoint:
      localStorage.getItem("appwrite_endpoint") ||
      process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ||
      "",
    projectId:
      localStorage.getItem("appwrite_project_id") ||
      process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ||
      "",
    databaseId:
      localStorage.getItem("appwrite_database_id") ||
      process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ||
      "",
    collectionId:
      localStorage.getItem("appwrite_collection_id") ||
      process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID ||
      "",
    bucketId:
      localStorage.getItem("appwrite_bucket_id") ||
      process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID ||
      "",
    geminiApiKey: localStorage.getItem("gemini_api_key") || "",
    backendUrl:
      localStorage.getItem("backend_url") ||
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      "http://localhost:5000",
  };
};

export const saveAppConfig = (config: Partial<AppwriteConfig>) => {
  if (!isBrowser) return;
  if (config.endpoint !== undefined)
    localStorage.setItem("appwrite_endpoint", config.endpoint);
  if (config.projectId !== undefined)
    localStorage.setItem("appwrite_project_id", config.projectId);
  if (config.databaseId !== undefined)
    localStorage.setItem("appwrite_database_id", config.databaseId);
  if (config.collectionId !== undefined)
    localStorage.setItem("appwrite_collection_id", config.collectionId);
  if (config.bucketId !== undefined)
    localStorage.setItem("appwrite_bucket_id", config.bucketId);
  if (config.geminiApiKey !== undefined)
    localStorage.setItem("gemini_api_key", config.geminiApiKey);
  if (config.backendUrl !== undefined)
    localStorage.setItem("backend_url", config.backendUrl);
};

export const clearAppConfig = () => {
  if (!isBrowser) return;
  localStorage.removeItem("appwrite_endpoint");
  localStorage.removeItem("appwrite_project_id");
  localStorage.removeItem("appwrite_database_id");
  localStorage.removeItem("appwrite_collection_id");
  localStorage.removeItem("appwrite_bucket_id");
  localStorage.removeItem("gemini_api_key");
  localStorage.removeItem("backend_url");
};

export const isAppwriteConfigured = (): boolean => {
  const config = getAppConfig();
  return !!(
    config.endpoint &&
    config.projectId &&
    config.databaseId &&
    config.collectionId
  );
};

let client: Client | null = null;
let databases: Databases | null = null;
let storage: Storage | null = null;
let account: Account | null = null;

const initAppwrite = () => {
  if (!isAppwriteConfigured()) return null;

  const config = getAppConfig();
  try {
    if (!client) {
      client = new Client()
        .setEndpoint(config.endpoint)
        .setProject(config.projectId);
      databases = new Databases(client);
      storage = new Storage(client);
      account = new Account(client);
    }
    return { databases, storage, account };
  } catch (error) {
    console.error("Appwrite init error:", error);
    return null;
  }
};

const getLocalContracts = (): Contract[] => {
  if (!isBrowser) return INITIAL_MOCK_CONTRACTS;
  const stored = localStorage.getItem("contract_intel_docs");
  if (!stored) {
    localStorage.setItem(
      "contract_intel_docs",
      JSON.stringify(INITIAL_MOCK_CONTRACTS),
    );
    return INITIAL_MOCK_CONTRACTS;
  }
  try {
    return JSON.parse(stored);
  } catch {
    return INITIAL_MOCK_CONTRACTS;
  }
};

const saveLocalContracts = (contracts: Contract[]) => {
  if (!isBrowser) return;
  localStorage.setItem("contract_intel_docs", JSON.stringify(contracts));
};

export const contractService = {
  async list(): Promise<Contract[]> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.databases) {
      const config = getAppConfig();
      try {
        const response = await appwrite.databases.listDocuments(
          config.databaseId,
          config.collectionId,
        );
        return response.documents.map((doc: any) => ({
          id: doc.$id,
          name: doc.name,
          type: doc.type,
          parties: JSON.parse(doc.parties || "[]"),
          effectiveDate: doc.effectiveDate,
          expiryDate: doc.expiryDate,
          renewalDate: doc.renewalDate,
          renewalType: doc.renewalType,
          value: Number(doc.value || 0),
          riskScore: doc.riskScore,
          status: doc.status,
          risks: JSON.parse(doc.risks || "[]"),
          clauses: JSON.parse(doc.clauses || "[]"),
          text: doc.text || "",
          fileId: doc.fileId || "",
          fileName: doc.fileName || "",
        }));
      } catch (error) {
        console.error(
          "Appwrite listing failed, falling back to local DB:",
          error,
        );
        return getLocalContracts();
      }
    }
    return getLocalContracts();
  },

  async get(id: string): Promise<Contract | null> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.databases) {
      const config = getAppConfig();
      try {
        const doc: any = await appwrite.databases.getDocument(
          config.databaseId,
          config.collectionId,
          id,
        );
        return {
          id: doc.$id,
          name: doc.name,
          type: doc.type,
          parties: JSON.parse(doc.parties || "[]"),
          effectiveDate: doc.effectiveDate,
          expiryDate: doc.expiryDate,
          renewalDate: doc.renewalDate,
          renewalType: doc.renewalType,
          value: Number(doc.value || 0),
          riskScore: doc.riskScore,
          status: doc.status,
          risks: JSON.parse(doc.risks || "[]"),
          clauses: JSON.parse(doc.clauses || "[]"),
          text: doc.text || "",
          fileId: doc.fileId || "",
          fileName: doc.fileName || "",
        };
      } catch (error) {
        console.error(
          "Appwrite fetch failed, falling back to local DB:",
          error,
        );
      }
    }
    const local = getLocalContracts();
    return local.find((c) => c.id === id) || null;
  },

  async create(contract: Omit<Contract, "id">): Promise<Contract> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.databases) {
      const config = getAppConfig();
      try {
        const id = ID.unique();
        const doc: any = await appwrite.databases.createDocument(
          config.databaseId,
          config.collectionId,
          id,
          {
            name: contract.name,
            type: contract.type,
            parties: JSON.stringify(contract.parties),
            effectiveDate: contract.effectiveDate,
            expiryDate: contract.expiryDate,
            renewalDate: contract.renewalDate,
            renewalType: contract.renewalType,
            value: Number(contract.value || 0),
            riskScore: contract.riskScore,
            status: contract.status,
            risks: JSON.stringify(contract.risks),
            clauses: JSON.stringify(contract.clauses),
            text: contract.text,
            fileId: contract.fileId || "",
            fileName: contract.fileName || "",
          },
        );
        return {
          ...contract,
          id: doc.$id,
        };
      } catch (error) {
        console.error(
          "Appwrite create failed, falling back to local DB:",
          error,
        );
      }
    }
    const local = getLocalContracts();
    const newContract: Contract = {
      ...contract,
      id: "contract-" + Date.now().toString(),
    };
    local.push(newContract);
    saveLocalContracts(local);
    return newContract;
  },

  async update(id: string, contract: Partial<Contract>): Promise<Contract> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.databases) {
      const config = getAppConfig();
      try {
        const fieldsToUpdate: any = {};
        if (contract.name !== undefined) fieldsToUpdate.name = contract.name;
        if (contract.type !== undefined) fieldsToUpdate.type = contract.type;
        if (contract.parties !== undefined)
          fieldsToUpdate.parties = JSON.stringify(contract.parties);
        if (contract.effectiveDate !== undefined)
          fieldsToUpdate.effectiveDate = contract.effectiveDate;
        if (contract.expiryDate !== undefined)
          fieldsToUpdate.expiryDate = contract.expiryDate;
        if (contract.renewalDate !== undefined)
          fieldsToUpdate.renewalDate = contract.renewalDate;
        if (contract.renewalType !== undefined)
          fieldsToUpdate.renewalType = contract.renewalType;
        if (contract.value !== undefined)
          fieldsToUpdate.value = Number(contract.value || 0);
        if (contract.riskScore !== undefined)
          fieldsToUpdate.riskScore = contract.riskScore;
        if (contract.status !== undefined)
          fieldsToUpdate.status = contract.status;
        if (contract.risks !== undefined)
          fieldsToUpdate.risks = JSON.stringify(contract.risks);
        if (contract.clauses !== undefined)
          fieldsToUpdate.clauses = JSON.stringify(contract.clauses);
        if (contract.text !== undefined) fieldsToUpdate.text = contract.text;
        if (contract.fileId !== undefined)
          fieldsToUpdate.fileId = contract.fileId;
        if (contract.fileName !== undefined)
          fieldsToUpdate.fileName = contract.fileName;

        const doc: any = await appwrite.databases.updateDocument(
          config.databaseId,
          config.collectionId,
          id,
          fieldsToUpdate,
        );
        return {
          id: doc.$id,
          name: doc.name,
          type: doc.type,
          parties: JSON.parse(doc.parties || "[]"),
          effectiveDate: doc.effectiveDate,
          expiryDate: doc.expiryDate,
          renewalDate: doc.renewalDate,
          renewalType: doc.renewalType,
          value: Number(doc.value || 0),
          riskScore: doc.riskScore,
          status: doc.status,
          risks: JSON.parse(doc.risks || "[]"),
          clauses: JSON.parse(doc.clauses || "[]"),
          text: doc.text || "",
          fileId: doc.fileId || "",
          fileName: doc.fileName || "",
        };
      } catch (error) {
        console.error(
          "Appwrite update failed, falling back to local DB:",
          error,
        );
      }
    }
    const local = getLocalContracts();
    const index = local.findIndex((c) => c.id === id);
    if (index !== -1) {
      local[index] = {
        ...local[index],
        ...contract,
      };
      saveLocalContracts(local);
      return local[index];
    }
    throw new Error("Contract not found");
  },

  async delete(id: string): Promise<boolean> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.databases) {
      const config = getAppConfig();
      try {
        await appwrite.databases.deleteDocument(
          config.databaseId,
          config.collectionId,
          id,
        );
        return true;
      } catch (error) {
        console.error(
          "Appwrite delete failed, falling back to local DB:",
          error,
        );
      }
    }
    const local = getLocalContracts();
    const filtered = local.filter((c) => c.id !== id);
    if (filtered.length !== local.length) {
      saveLocalContracts(filtered);
      return true;
    }
    return false;
  },

  async uploadFile(file: File): Promise<string> {
    const appwrite = initAppwrite();
    if (appwrite && appwrite.storage) {
      const config = getAppConfig();
      try {
        const id = ID.unique();
        const response = await appwrite.storage.createFile(
          config.bucketId,
          id,
          file,
        );
        return response.$id;
      } catch (error) {
        console.error(
          "Appwrite storage upload failed, falling back to mock file ID:",
          error,
        );
      }
    }
    return "mock-file-" + Date.now().toString();
  },

  getFileUrl(fileId: string): string {
    const appwrite = initAppwrite();
    if (
      appwrite &&
      appwrite.storage &&
      !fileId.startsWith("mock-file-") &&
      fileId
    ) {
      const config = getAppConfig();
      try {
        const url = appwrite.storage.getFileView(config.bucketId, fileId);
        return url.toString();
      } catch (error) {
        console.error("Appwrite getFileView failed:", error);
      }
    }
    return "#";
  },
};

export const authService = {
  async login(email: string, password: string): Promise<boolean> {
    const appwrite = initAppwrite();
    if (appwrite && account) {
      try {
        try {
          await account.deleteSession('current');
        } catch {}
        await account.createEmailPasswordSession(email, password);
        return true;
      } catch (error) {
        console.error('Appwrite login failed:', error);
        throw error;
      }
    }
    
    if (email === 'admin@intelcontract.com' && password === 'admin123') {
      if (isBrowser) {
        sessionStorage.setItem('mock_auth_token', 'mock-active-session-token');
      }
      return true;
    }
    throw new Error('Invalid credentials. Use admin@intelcontract.com / admin123 in Demo Mode.');
  },

  async loginWithGoogle(): Promise<boolean> {
    const appwrite = initAppwrite();
    if (appwrite && account) {
      try {
        const origin = isBrowser ? window.location.origin : "http://localhost:3000";
        await account.createOAuth2Session(OAuthProvider.Google, origin, `${origin}?error=google_auth_failed`);
        return true;
      } catch (error) {
        console.error('Appwrite Google login failed:', error);
        throw error;
      }
    }

    if (isBrowser) {
      sessionStorage.setItem('mock_auth_token', 'mock-google-session-token');
    }
    return true;
  },

  async logout(): Promise<boolean> {
    const appwrite = initAppwrite();
    if (appwrite && account) {
      try {
        await account.deleteSession('current');
        return true;
      } catch (error) {
        console.error('Appwrite logout failed:', error);
      }
    }
    
    if (isBrowser) {
      sessionStorage.removeItem('mock_auth_token');
    }
    return true;
  },

  async getCurrentUser(): Promise<{ email: string; name: string } | null> {
    const appwrite = initAppwrite();
    if (isAppwriteConfigured() && appwrite && account) {
      try {
        const user = await account.get();
        return {
          email: user.email,
          name: user.name
        };
      } catch (error) {
        console.error('Appwrite get user failed:', error);
        return null;
      }
    }

    if (isBrowser) {
      const token = sessionStorage.getItem('mock_auth_token');
      if (token === 'mock-active-session-token') {
        return {
          email: 'admin@intelcontract.com',
          name: 'Administrator'
        };
      } else if (token === 'mock-google-session-token') {
        return {
          email: 'google.user@intelcontract.com',
          name: 'Google User'
        };
      }
    }
    return null;
  },

  async signup(email: string, password: string, name: string): Promise<boolean> {
    const appwrite = initAppwrite();
    if (appwrite && account) {
      try {
        await account.create(ID.unique(), email, password, name);
        await account.createEmailPasswordSession(email, password);
        return true;
      } catch (error) {
        console.error('Appwrite signup failed:', error);
        throw error;
      }
    }
    throw new Error('Signups are only supported in Connected Appwrite Mode.');
  }
};
