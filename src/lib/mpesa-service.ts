import axios from "axios";

export interface StkPushRequest {
  amount: number;
  phone: string;
  invoiceNumber: string;
}

export interface StkPushResponse {
  success: boolean;
  merchantRequestId?: string;
  checkoutRequestId?: string;
  responseDescription?: string;
  error?: string;
}

export interface CallbackData {
  merchantRequestId: string;
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  mpesaReceipt?: string;
  phone?: string;
  amount?: number;
}

export interface MpesaService {
  createSTKPush(request: StkPushRequest): Promise<StkPushResponse>;
  verifyTransaction(checkoutRequestId: string): Promise<boolean>;
  processCallback(callbackData: CallbackData): Promise<void>;
  registerUrl(callbackUrl?: string): Promise<{ success: boolean; error?: string }>;
}

class SandboxMpesaService implements MpesaService {
  async createSTKPush(request: StkPushRequest): Promise<StkPushResponse> {
    try {
      const { amount, phone, invoiceNumber } = request;

      const auth = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
      ).toString("base64");

      const tokenRes = await axios.get(
        "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
        { headers: { Authorization: `Basic ${auth}` } }
      );

      console.log('Token response:', tokenRes.data);

      const token = tokenRes.data.access_token;

      const timestamp = new Date()
        .toISOString()
        .replace(/[^0-9]/g, "")
        .slice(0, 14);

      console.log('timestamp:', timestamp);

      const password = Buffer.from(
        `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
      ).toString("base64");

      const tillNumber = process.env.MPESA_TILL_NUMBER || process.env.MPESA_SHORTCODE;

      const stkData = {
          BusinessShortCode: process.env.MPESA_SHORTCODE,
          Password: password,
          Timestamp: timestamp,
          TransactionType: "CustomerBuyGoodsOnline",
          Amount: Math.floor(amount),
          PartyA: phone,
          PartyB: tillNumber,
          PhoneNumber: phone,
          CallBackURL: `${process.env.MPESA_CALLBACK_URL}`,
          AccountReference: invoiceNumber,
          TransactionDesc: "POS Payment",
      };

      console.log('stkData:', stkData);

      const stkRes = await axios.post("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest", stkData, { headers: { Authorization: `Bearer ${token}` } } );

      console.log('STK Push response:', stkRes.data);

      return {
        success: true,
        merchantRequestId: stkRes.data.MerchantRequestID,
        checkoutRequestId: stkRes.data.CheckoutRequestID,
        responseDescription: stkRes.data.ResponseDescription,
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      return { success: false, error: message };
    }
  }

  async verifyTransaction(checkoutRequestId: string): Promise<boolean> {
    try {
      const auth = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
      ).toString("base64");

      const tokenRes = await axios.get(
        "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
        { headers: { Authorization: `Basic ${auth}` } }
      );

      const token = tokenRes.data.access_token;

      const timestamp = new Date()
        .toISOString()
        .replace(/[^0-9]/g, "")
        .slice(0, 14);

      const password = Buffer.from(
        `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
      ).toString("base64");

      const res = await axios.post(
        "https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query",
        {
          BusinessShortCode: process.env.MPESA_SHORTCODE,
          Password: password,
          Timestamp: timestamp,
          CheckoutRequestID: checkoutRequestId,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return res.data.ResultCode === "0";
    } catch {
      return false;
    }
  }

  async registerUrl(callbackUrl?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const auth = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
      ).toString("base64");

      const tokenRes = await axios.get(
        "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
        { headers: { Authorization: `Basic ${auth}` } }
      );

      const token = tokenRes.data.access_token;
      const url = callbackUrl || process.env.MPESA_CALLBACK_URL;

      if (!url) {
        return { success: false, error: "No callback URL provided and MPESA_CALLBACK_URL is not set" };
      }

      const res = await axios.post(
        "https://sandbox.safaricom.co.ke/mpesa/c2b/v2/registerurl",
        {
          ShortCode: process.env.MPESA_SHORTCODE,
          ResponseType: "Completed",
          ConfirmationURL: url,
          ValidationURL: url,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log("Register URL response:", JSON.stringify(res.data));
      return { success: res.data.ResponseCode === "0" };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      let details = message;
      if (axios.isAxiosError(error) && error.response?.data) {
        details = JSON.stringify(error.response.data);
      }
      console.error("Register URL error:", details);
      return { success: false, error: details };
    }
  }

  async processCallback(callbackData: CallbackData): Promise<void> {
    const { prisma } = await import("./prisma");

    if (callbackData.resultCode === 0) {
      await prisma.transaction.updateMany({
        where: {
          invoiceNumber: callbackData.merchantRequestId,
        },
        data: {
          status: "PAID",
          mpesaReceipt: callbackData.mpesaReceipt || null,
          phone: callbackData.phone || null,
        },
      });
    } else {
      await prisma.transaction.updateMany({
        where: {
          invoiceNumber: callbackData.merchantRequestId,
        },
        data: {
          status: "FAILED",
        },
      });
    }
  }
}

class MockMpesaService implements MpesaService {
  async createSTKPush(request: StkPushRequest): Promise<StkPushResponse> {
    return {
      success: true,
      merchantRequestId: `MRID-${Date.now()}`,
      checkoutRequestId: `CRID-${Date.now()}`,
      responseDescription: "Success. Request accepted for processing",
    };
  }

  async verifyTransaction(_checkoutRequestId: string): Promise<boolean> {
    return true;
  }

  async registerUrl(_callbackUrl?: string): Promise<{ success: boolean; error?: string }> {
    return { success: true };
  }

  async processCallback(callbackData: CallbackData): Promise<void> {
    const { prisma } = await import("./prisma");

    if (callbackData.resultCode === 0) {
      await prisma.transaction.updateMany({
        where: {
          invoiceNumber: callbackData.merchantRequestId,
        },
        data: {
          status: "PAID",
          mpesaReceipt: callbackData.mpesaReceipt || null,
          phone: callbackData.phone || null,
        },
      });
    } else {
      await prisma.transaction.updateMany({
        where: {
          invoiceNumber: callbackData.merchantRequestId,
        },
        data: {
          status: "FAILED",
        },
      });
    }
  }
}

const useMock =
  process.env.MPESA_CONSUMER_KEY &&
  process.env.MPESA_CONSUMER_SECRET &&
  process.env.MPESA_PASSKEY &&
  process.env.MPESA_SHORTCODE
    ? false
    : true;

export const mpesaService: MpesaService = useMock
  ? new MockMpesaService()
  : new SandboxMpesaService();
