import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const name = (formData.get("name") as string) || "bill.jpg";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const pinataJwt = process.env.PINATA_JWT;
    const apiKey = process.env.NEXT_PUBLIC_PINATA_API_KEY || process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_KEY;

    if (!pinataJwt && (!apiKey || !secretKey)) {
      // Return a deterministic fake CID for demo purposes
      const fakeCID = `Qm${Buffer.from(name + Date.now()).toString("base64").slice(0, 44)}`;
      return NextResponse.json({ cid: fakeCID, url: `https://gateway.pinata.cloud/ipfs/${fakeCID}` });
    }

    // Upload to Pinata
    const pinataForm = new FormData();
    pinataForm.append("file", file, name);
    pinataForm.append(
      "pinataMetadata",
      JSON.stringify({ name: `FundChain-Bill-${Date.now()}` })
    );
    pinataForm.append(
      "pinataOptions",
      JSON.stringify({ cidVersion: 1 })
    );

    const headers: Record<string, string> = {};
    if (pinataJwt) {
      headers["Authorization"] = `Bearer ${pinataJwt}`;
    } else {
      headers["pinata_api_key"] = apiKey!;
      headers["pinata_secret_api_key"] = secretKey!;
    }

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: headers,
      body: pinataForm,
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Pinata error: ${err}`);
    }

    const data = await response.json();
    const cid = data.IpfsHash;

    return NextResponse.json({
      cid,
      url: `https://gateway.pinata.cloud/ipfs/${cid}`,
    });
  } catch (err: any) {
    console.error("upload-ipfs error:", err);
    return NextResponse.json(
      { error: "IPFS upload failed", details: err.message },
      { status: 500 }
    );
  }
}
