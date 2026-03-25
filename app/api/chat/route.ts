import { GoogleGenerativeAI, FunctionDeclaration, SchemaType, Tool } from "@google/generative-ai";
import { NextResponse } from "next/server";

const systemInstruction = `You are a spreadsheet assistant. Your only way to communicate or manipulate the spreadsheet is by calling tools to modify the grid or read the grid.
You will NEVER respond with plain text explanations of what you are doing. Always use the provided tools (update_cells, append_rows, clear_sheet, read_sheet).
When a user asks you to add data, figure out what they want and append it or update it.
If they just ask a question, you may still need to use read_sheet to see data, then you can reply with text or just output the data to the grid. Even when just answering, prefer updating the grid if it's a request to "add x". If you must say something, keep it less than 2 sentences.`;

const updateCellsFunc: FunctionDeclaration = {
  name: "update_cells",
  description: "Overwrites a specific area in the spreadsheet grid.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      range: {
        type: SchemaType.OBJECT,
        properties: {
          startRow: { type: SchemaType.INTEGER },
          startCol: { type: SchemaType.INTEGER },
          endRow: { type: SchemaType.INTEGER },
          endCol: { type: SchemaType.INTEGER },
        },
        required: ["startRow", "startCol", "endRow", "endCol"],
      },
      values: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.ARRAY,
          items: { type: SchemaType.STRING },
        },
      },
    },
    required: ["range", "values"],
  },
};

const appendRowsFunc: FunctionDeclaration = {
  name: "append_rows",
  description: "Adds new rows to the bottom of the current data in the spreadsheet.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      values: {
        type: SchemaType.ARRAY,
        items: {
          type: SchemaType.ARRAY,
          items: { type: SchemaType.STRING },
        },
      },
    },
    required: ["values"],
  },
};

const clearSheetFunc: FunctionDeclaration = {
  name: "clear_sheet",
  description: "Resets and clears the entire spreadsheet grid.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {}, // No parameters needed
  },
};

const readSheetFunc: FunctionDeclaration = {
  name: "read_sheet",
  description: "Returns the current state of the spreadsheet grid so you can see what data is present.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {}, // No parameters needed
  },
};

const tools: Tool[] = [
  {
    functionDeclarations: [updateCellsFunc, appendRowsFunc, clearSheetFunc, readSheetFunc],
  },
];

export async function POST(req: Request) {
  try {
    const { history, apiKey } = await req.json();

    if (!apiKey) {
      return NextResponse.json({ error: "No API key provided" }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      tools: tools,
      systemInstruction: systemInstruction,
    });

    // The history might contain function calls and responses.
    const chat = model.startChat({
      history: history.slice(0, -1), // Everything except the very last user message
    });

    const msg = history[history.length - 1].parts[0].text || "";
    
    // We send the latest message or if the last message was a function response
    let result;
    if (history[history.length - 1].role === "function") {
      // It's a function response from the client
      const functionResponses = history[history.length - 1].parts.map((part: any) => ({
        functionResponse: part.functionResponse,
      }));
      result = await chat.sendMessage(functionResponses);
    } else {
      result = await chat.sendMessage(msg);
    }

    const response = result.response;
    
    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
      return NextResponse.json({
        role: "model",
        parts: functionCalls.map(call => ({
          functionCall: {
            name: call.name,
            args: call.args,
          }
        }))
      });
    }

    return NextResponse.json({
      role: "model",
      parts: [{ text: response.text() }]
    });

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
