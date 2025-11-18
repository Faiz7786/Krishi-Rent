const API_URL = "https://script.google.com/macros/s/AKfycbx_rtPQp8Yn0Y3UqYO46h3DzdLgvbWInCUvxlQO-Ntya0gzL1PpZKRN6PKlTa7CJfahiw/exec";

exports.handler = async (event, context) => {
  const method = event.httpMethod;

  // Handle preflight CORS request
  if (method === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
      },
    };
  }

  try {
    const response = await fetch(API_URL, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: method === "GET" ? undefined : event.body
    });

    const result = await response.text();

    return {
      statusCode: response.status,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Content-Type": "application/json"
      },
      body: result
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ error: err.message })
    };
  }
};
