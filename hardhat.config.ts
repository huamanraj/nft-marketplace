import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "hardhat-deploy"
const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
      saveDeployments: true,
    },
    sepolia: {
      url: "https://sepolia.infura.io/v3/98806a1092fd4074abcdac05a0540721",
      accounts: [
        "26f132fd3c22733dcd98332004354ab964b7465e8b3f22a14c91ae2a059e61e3",
      ],
    },
  },
};

export default config;
