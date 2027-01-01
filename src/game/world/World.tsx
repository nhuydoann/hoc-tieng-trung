"use client";

import Buildings from "./Buildings";
import Exit6 from "./Exit6";
import Far from "./Far";
import Gate from "./Gate";
import Ground from "./Ground";
import Props from "./Props";
import Sky from "./Sky";

export default function World() {
  return (
    <>
      <Sky />
      <Ground />
      <Buildings />
      <Far />
      <Exit6 />
      <Gate />
      <Props />
    </>
  );
}
