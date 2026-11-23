import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { requireStoreSession } from "@/lib/store";

// ============================================
// FLEXIBLE VARIANT VALIDATION
// ============================================

function isValidVariantOption(option: any): boolean {
  return (
    typeof option === "object" &&
    typeof option.id === "string" &&
    typeof option.value === "string" &&
    (option.price === undefined || typeof option.price === "number") &&
    (option.stock === undefined || typeof option.stock === "number") &&
    (option.meta === undefined || typeof option.meta === "object")
  );
}

function isValidVariantGroup(group: any): boolean {
  return (
    typeof group === "object" &&
    typeof group.id === "string" &&
    typeof group.title === "string" &&
    ["select", "text", "size", "color"].includes(group.type) &&
    typeof group.allowPrice === "boolean" &&
    typeof group.allowStock === "boolean" &&
    Array.isArray(group.options) &&
    group.options.every((opt: any) => isValidVariantOption(opt))
  );
}

function isValidVariantGroups(variantGroups: any): boolean {
  if (!Array.isArray(variantGroups)) return false;
  return variantGroups.every((group) => isValidVariantGroup(group));
}

// ============================================
// ROUTES
// ============================================
const PRODUCT_FIELDS = [
  "id",
  "store_id",
  "title",
  "description",
  "price",
  "discount_price",
  "stock",
  "images",
  "is_active",
  "pin",
  "created_at",
  "updated_at",
  "category_id",
  "variantGroups",
  "sales_count",
  "cost_price",
  "preorder_enabled",
  "preorder_label",
  "gift",
  "review",
].join(", ");

async function resolveStoreId(req: Request): Promise<string | null> {
  const { searchParams } = new URL(req.url);
  const fromParam = searchParams.get("store_id");
  if (fromParam) return fromParam;

  const host = req.headers.get("host") ?? "";
  const subdomain = host.split(".")[0];
  const isValidSubdomain =
    subdomain &&
    subdomain !== "localhost" &&
    subdomain !== "www" &&
    !subdomain.includes(":");

  if (isValidSubdomain) {
    const { data: bySubdomain } = await supabaseAdmin
      .from("stores")
      .select("id")
      .eq("subdomain", subdomain)
      .single();
    if (bySubdomain) return bySubdomain.id;

    const { data: bySlug } = await supabaseAdmin
      .from("stores")
      .select("id")
      .eq("slug", subdomain)
      .single();
    if (bySlug) return bySlug.id;
  }

  try {
    const user = await requireStoreSession();
    return user.id;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category_id = searchParams.get("category_id");

    const store_id = await resolveStoreId(req);
    if (!store_id) {
      return NextResponse.json(
        {
          success: false,
          message: "Store ID is required or invalid tenant subdomain",
        },
        { status: 400 },
      );
    }

    const [ownResult, importedResult] = await Promise.all([
      (() => {
        let q = supabaseAdmin
          .from("products")
          .select(PRODUCT_FIELDS)
          .eq("store_id", store_id);
        if (category_id) q = q.eq("category_id", category_id);
        return q.order("created_at", { ascending: false });
      })(),

      supabaseAdmin
        .from("store_products")
        .select(
          `
    allocated_quantity,
    products (
      id, store_id, title, description, price, discount_price,
      stock, images, is_active, pin, created_at, updated_at,
      category_id, variantGroups, sales_count, cost_price,
      preorder_enabled, preorder_label, gift, review
    )
  `,
        )
        .eq("retail_store_id", store_id),
    ]);

    if (ownResult.error) {
      return NextResponse.json(
        { success: false, message: ownResult.error.message },
        { status: 500 },
      );
    }

    const imported = (importedResult.data ?? [])
      .filter((sp) => sp.products)
      .map((sp) => ({
        ...(sp.products as any),
        stock: sp.allocated_quantity,
        is_imported: true,
      }));

    return NextResponse.json({
      success: true,
      data: [...(ownResult.data ?? []), ...imported],
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: err.message === "Unauthorized" ? 401 : 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireStoreSession();

    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      console.error("Failed to parse request body:", parseError);
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const {
      title,
      description,
      price,
      discount_price,
      stock,
      images,
      category_id,
      variantGroups,
      pin,
      cost_price,
      preorder_enabled,
      preorder_label,
      gift,
      review,
    } = body;

    // ============================================
    // VALIDATION
    // ============================================
    let parsedCostPrice = null;
    if (cost_price !== undefined && cost_price !== null && cost_price !== "") {
      parsedCostPrice = parseFloat(cost_price);
      if (isNaN(parsedCostPrice) || parsedCostPrice < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid cost price" },
          { status: 400 },
        );
      }
    }
    if (!title || title.trim() === "") {
      return NextResponse.json(
        { success: false, message: "Title is required" },
        { status: 400 },
      );
    }

    if (price === undefined || price === null || isNaN(Number(price))) {
      return NextResponse.json(
        { success: false, message: "Valid price is required" },
        { status: 400 },
      );
    }

    const parsedPrice = parseFloat(price);
    if (parsedPrice < 0) {
      return NextResponse.json(
        { success: false, message: "Price cannot be negative" },
        { status: 400 },
      );
    }

    const parsedStock =
      stock !== undefined && stock !== null ? parseInt(stock) : 0;

    if (parsedStock < 0) {
      return NextResponse.json(
        { success: false, message: "Stock cannot be negative" },
        { status: 400 },
      );
    }

    let parsedDiscountPrice = null;
    if (
      discount_price !== undefined &&
      discount_price !== null &&
      discount_price !== ""
    ) {
      parsedDiscountPrice = parseFloat(discount_price);
      if (isNaN(parsedDiscountPrice) || parsedDiscountPrice < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid discount price" },
          { status: 400 },
        );
      }
    }

    const isPinned = pin !== undefined ? Boolean(pin) : false;
    const isGift = gift !== undefined ? Boolean(gift) : false;

    const imageArray = Array.isArray(images) ? images : [];

    // Validate variantGroups if provided
    let variantGroupsArray: any[] = [];
    if (variantGroups !== undefined) {
      if (!isValidVariantGroups(variantGroups)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Invalid variant groups structure. Each group must have id, title, type (select|text|size|color), allowPrice, allowStock, and options array.",
          },
          { status: 400 },
        );
      }
      variantGroupsArray = variantGroups;
    }

    // Validate review if provided
    let parsedReview = null;
    if (review !== undefined && review !== null) {
      if (typeof review !== "object" || Array.isArray(review)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid review format, expected an object.",
          },
          { status: 400 },
        );
      }
      if (Object.keys(review).length > 0) {
        const startVal = Number(review.start);
        if (
          !review.name ||
          typeof review.name !== "string" ||
          !review.gender ||
          typeof review.gender !== "string" ||
          isNaN(startVal) ||
          startVal < 0 ||
          startVal > 5 ||
          typeof review.comment !== "string"
        ) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Review must contain string name, string gender, number start (0-5), and string comment.",
            },
            { status: 400 },
          );
        }
        parsedReview = {
          name: review.name,
          gender: review.gender,
          start: startVal,
          comment: review.comment,
        };
      }
    }

    // ============================================
    // INSERT
    // ============================================

    const { data, error } = await supabaseAdmin
      .from("products")
      .insert({
        store_id: user.id,
        title: title.trim(),
        description: description?.trim() || "",
        price: parsedPrice,
        discount_price: parsedDiscountPrice,
        stock: parsedStock,
        images: imageArray,
        category_id: category_id || null,
        variantGroups: variantGroupsArray,
        pin: isPinned,
        sales_count: 0,
        cost_price: parsedCostPrice,
        preorder_enabled: preorder_enabled === true,
        preorder_label: preorder_label || null,
        gift: isGift,
        review: parsedReview,
      })
      .select(
        "id, title, description, price, discount_price, stock, images, category_id, variantGroups, pin, sales_count, cost_price, preorder_enabled, preorder_label, gift, review",
      )
      .single();

    if (error) {
      console.error("INSERT product error:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err: any) {
    console.error("POST product catch error:", err);
    const isAuth = err.message === "Unauthorized";
    return NextResponse.json(
      { success: false, message: err.message || "Internal server error" },
      { status: isAuth ? 401 : 500 },
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireStoreSession();

    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      console.error("Failed to parse request body:", parseError);
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const {
      id,
      title,
      description,
      price,
      discount_price,
      stock,
      images,
      category_id,
      variantGroups,
      pin,
      cost_price,
      preorder_enabled,
      preorder_label,
      gift,
      review,
    } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Product ID required" },
        { status: 400 },
      );
    }

    // ============================================
    // BUILD UPDATES
    // ============================================

    const updates: any = {};
    if (cost_price !== undefined) {
      if (cost_price === "" || cost_price === null) {
        updates.cost_price = null;
      } else {
        const parsedCostPrice = parseFloat(cost_price);
        if (isNaN(parsedCostPrice) || parsedCostPrice < 0) {
          return NextResponse.json(
            { success: false, message: "Invalid cost price" },
            { status: 400 },
          );
        }
        updates.cost_price = parsedCostPrice;
      }
    }
    if (title !== undefined) {
      if (title.trim() === "") {
        return NextResponse.json(
          { success: false, message: "Title cannot be empty" },
          { status: 400 },
        );
      }
      updates.title = title.trim();
    }

    if (description !== undefined) {
      updates.description = description?.trim() || "";
    }

    if (price !== undefined) {
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid price" },
          { status: 400 },
        );
      }
      updates.price = parsedPrice;
    }

    if (discount_price !== undefined) {
      if (discount_price === "" || discount_price === null) {
        updates.discount_price = null;
      } else {
        const parsedDiscountPrice = parseFloat(discount_price);
        if (isNaN(parsedDiscountPrice) || parsedDiscountPrice < 0) {
          return NextResponse.json(
            { success: false, message: "Invalid discount price" },
            { status: 400 },
          );
        }
        updates.discount_price = parsedDiscountPrice;
      }
    }

    if (stock !== undefined) {
      const parsedStock = parseInt(stock);
      if (isNaN(parsedStock) || parsedStock < 0) {
        return NextResponse.json(
          { success: false, message: "Invalid stock" },
          { status: 400 },
        );
      }
      updates.stock = parsedStock;
    }

    if (images !== undefined) {
      updates.images = Array.isArray(images) ? images : [];
    }

    if (pin !== undefined) {
      updates.pin = Boolean(pin);
    }

    if (gift !== undefined) {
      updates.gift = Boolean(gift);
    }

    // Validate variantGroups if provided
    if (variantGroups !== undefined) {
      if (!isValidVariantGroups(variantGroups)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Invalid variant groups structure. Each group must have id, title, type (select|text), allowPrice, allowStock, and options array.",
          },
          { status: 400 },
        );
      }
      updates.variantGroups = variantGroups;
    }

    // Validate review if provided
    if (review !== undefined) {
      if (review === null || Object.keys(review).length === 0) {
        updates.review = null;
      } else {
        if (typeof review !== "object" || Array.isArray(review)) {
          return NextResponse.json(
            {
              success: false,
              message: "Invalid review format, expected an object.",
            },
            { status: 400 },
          );
        }
        const startVal = Number(review.start);
        if (
          !review.name ||
          typeof review.name !== "string" ||
          !review.gender ||
          typeof review.gender !== "string" ||
          isNaN(startVal) ||
          startVal < 0 ||
          startVal > 5 ||
          typeof review.comment !== "string"
        ) {
          return NextResponse.json(
            {
              success: false,
              message:
                "Review must contain string name, string gender, number start (0-5), and string comment.",
            },
            { status: 400 },
          );
        }
        updates.review = {
          name: review.name,
          gender: review.gender,
          start: startVal,
          comment: review.comment,
        };
      }
    }

    if (category_id !== undefined) {
      updates.category_id = category_id === "" ? null : category_id;
    }

    if (preorder_enabled !== undefined) {
      updates.preorder_enabled = Boolean(preorder_enabled);
    }
    if (preorder_label !== undefined) {
      updates.preorder_label = preorder_label || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "No updates provided" },
        { status: 400 },
      );
    }

    // ============================================
    // UPDATE
    // ============================================

    const { data, error } = await supabaseAdmin
      .from("products")
      .update(updates)
      .eq("id", id)
      .eq("store_id", user.id)
      .select(
        "id, title, description, price, discount_price, stock, images, category_id, variantGroups, pin, sales_count, cost_price, preorder_enabled, preorder_label, gift, review",
      )
      .single();

    if (error) {
      console.error("UPDATE product error:", error);

      if (error.code === "PGRST116") {
        return NextResponse.json(
          { success: false, message: "Product not found or access denied" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("PATCH product catch error:", err);
    const isAuth = err.message === "Unauthorized";
    return NextResponse.json(
      { success: false, message: err.message || "Internal server error" },
      { status: isAuth ? 401 : 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireStoreSession();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Product ID required" },
        { status: 400 },
      );
    }

    const { error } = await supabaseAdmin
      .from("products")
      .delete()
      .eq("id", id)
      .eq("store_id", user.id);

    if (error) {
      console.error("DELETE product error:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 },
      );
    }
    return NextResponse.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (err: any) {
    console.error("DELETE product catch error:", err);
    const isAuth = err.message === "Unauthorized";
    return NextResponse.json(
      { success: false, message: err.message || "Internal server error" },
      { status: isAuth ? 401 : 500 },
    );
  }
}
