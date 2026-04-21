import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ABCModule", (m) => {
  const baseURI = m.getParameter("baseURI", "https://your-metadata-url.com/");

  const abc = m.contract("ABC", [baseURI]);

  return { abc };
});
